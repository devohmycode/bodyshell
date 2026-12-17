// The gallery's family for AI products: a conversation that runs on a
// script (no model is called), then each component on its own, with a
// button to replay what it does over time.
import { GlobeIcon, ImageIcon, PaperclipIcon, RotateCwIcon, SearchIcon, SparklesIcon } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { CommandPalette } from "../../components/ui/command-palette.tsx";
import { sameShortcut, shortcutText } from "../../components/ui/lib/commands.ts";
import { shortcuts } from "../../shortcuts.ts";
import { afterPalette, agentCommands } from "./agent-commands.ts";

import { type ActivityItem, AgentActivity } from "../../components/ui/agent-activity.tsx";
import { Avatar, AvatarFallback } from "../../components/ui/avatar.tsx";
import { Button } from "../../components/ui/button.tsx";
import { CitationMarker, Citations, type CitationSource, CitationSources } from "../../components/ui/citations.tsx";
import { CodeBlock } from "../../components/ui/code-block.tsx";
import { AnswerContext } from "../../components/ui/answer-context.tsx";
import { ContextMeter, type ContextSegment } from "../../components/ui/context-meter.tsx";
import {
  EditApproval,
  type EditRequest,
  type EditChoice,
  type EditFile,
  type EditResult,
} from "../../components/ui/edit-approval.tsx";
import { type DiffLine, FileDiff } from "../../components/ui/file-diff.tsx";
import {
  Message,
  MessageAvatar,
  MessageBody,
  MessageContent,
  MessageFooter,
  MessageHeader,
  MessageTyping,
} from "../../components/ui/message.tsx";
import {
  type Feedback,
  MessageAction,
  MessageActions,
  MessageCopyAction,
  MessageFeedback,
} from "../../components/ui/message-actions.tsx";
import { MessageScroller } from "../../components/ui/message-scroller.tsx";
import { type PromptAction, PromptInput, type PromptModel } from "../../components/ui/prompt-input.tsx";
import { ResponseStream } from "../../components/ui/response-stream.tsx";
import { RunActivity, type RunTask } from "../../components/ui/run-activity.tsx";
import { Suggestion, Suggestions } from "../../components/ui/suggestions.tsx";
import { ThinkingLoader } from "../../components/ui/thinking-loader.tsx";
import { type TodoItem, TodoList, type TodoStatus } from "../../components/ui/todo-list.tsx";
import { type ApprovalStatus, ToolApproval } from "../../components/ui/tool-approval.tsx";
import {
  ToolCall,
  ToolCallError,
  ToolCallGroup,
  ToolCallSection,
  type ToolCallStatus,
} from "../../components/ui/tool-call.tsx";
import { type Messages, useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

type Texts = Messages["gallery"]["agentsDemo"];

// What the scripted tools search for and read: code and addresses, the same in every language.
const PALETTE_QUERY = "derivePalette";
const WEB_QUERY = "WCAG text contrast";
const PAGE = "example.org/contrast";

/** The context in use, by kind: the labels come from the messages. */
const TOKENS = { system: 6_200, files: 41_000, messages: 28_500, tools: 12_300 } as const;

function contextOf(
  texts: Texts["context"],
  tokens: Readonly<Record<keyof typeof TOKENS, number>>,
): Array<ContextSegment> {
  return (Object.keys(TOKENS) as Array<keyof typeof TOKENS>).map((key) => ({
    key,
    label: texts[key],
    tokens: tokens[key],
  }));
}

type Stage = "thinking" | "tool" | "streaming" | "complete";

interface Turn {
  readonly id: number;
  /** What was asked; null for the sample question, which follows the language in use. */
  readonly question: string | null;
  readonly stage: Stage;
  /** How much of the answer has arrived, in characters: all of it at Infinity. */
  readonly shown: number;
  /** Seconds of thought, for a turn that was over before the page opened. */
  readonly seconds?: number;
  readonly stoppedAt?: Stage;
}

// The two reads start together. Keep their results in start order, even though
// the second one finishes first. Only the original run has a failed check.
function tasksFor(turn: Turn, texts: Texts): RunTask[] {
  const pending = turn.stage === "tool" || turn.stoppedAt === "tool";
  const read = (duration: number, result: string) =>
    pending
      ? { status: turn.stoppedAt ? ("cancelled" as const) : ("running" as const) }
      : { status: "success" as const, duration: texts.seconds(duration), result };
  const reads: RunTask = {
    id: "read",
    kind: "read",
    title: texts.run.read,
    parallel: true,
    calls: [
      {
        id: "palette",
        name: "read_file",
        target: "src/theme/palette.ts",
        ...read(0.8, "export function derivePalette(background: string, accent: string)"),
      },
      { id: "themes", name: "read_file", target: "src/theme/bundledThemes.ts", ...read(0.3, "const SPECS = [ … ]") },
    ],
  };
  const search: RunTask = {
    id: "search",
    kind: "search",
    title: texts.conversation.searchingIn(PALETTE_QUERY, "src/theme"),
    calls: [
      {
        id: "query",
        name: "search_files",
        target: PALETTE_QUERY,
        ...read(1.4, "src/theme/palette.ts:42\nsrc/theme/bundledThemes.ts:18"),
      },
    ],
  };
  if (pending) return [search, reads];
  return [
    search,
    reads,
    {
      id: "check",
      kind: "tool",
      title: texts.run.check,
      calls: [
        {
          id: "contrast",
          name: "check_contrast",
          target: "src/theme",
          duration: texts.seconds(0.6),
          ...(turn.seconds === undefined
            ? { status: "success", result: texts.run.passed }
            : { status: "error", error: texts.run.unavailable }),
        },
      ],
    },
  ];
}

function AssistantTurn({ turn, onRetry }: { readonly turn: Turn; readonly onRetry: () => void }) {
  const { t } = useI18n();
  const { copy: copyLabels, feedback: feedbackLabels, thinking: thinkingLabels, toolCall: toolCallLabels } = t.ui;
  const texts = t.gallery.agentsDemo;
  const answer = texts.conversation.answer.slice(0, turn.shown);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const answered = turn.stage === "streaming" || turn.stage === "complete";
  return (
    <Message from="assistant" animateIn={turn.seconds === undefined}>
      <MessageAvatar>
        <Avatar size="sm" shape="square">
          <AvatarFallback className="bg-primary/15 text-foreground">
            <SparklesIcon aria-hidden />
          </AvatarFallback>
        </Avatar>
      </MessageAvatar>
      <MessageBody className="gap-2">
        <ThinkingLoader
          variant="plain"
          phases={texts.phases}
          interval={800}
          done={turn.stage !== "thinking"}
          {...(turn.seconds === undefined ? {} : { duration: turn.seconds })}
          labels={thinkingLabels}
        />
        {turn.stage !== "thinking" && turn.stoppedAt !== "thinking" && (
          <ToolCall
            name="search_files"
            summary={texts.conversation.searchingIn(PALETTE_QUERY, "src/theme")}
            icon={<SearchIcon />}
            status={turn.stage === "tool" ? "running" : turn.stoppedAt === "tool" ? "cancelled" : "success"}
            {...(turn.stage === "tool" || turn.stoppedAt === "tool" ? {} : { duration: texts.seconds(1.4) })}
            labels={toolCallLabels}
            className="animate-rise"
          >
            <ToolCallSection
              title={texts.arguments}
              copyText={'{ "query": "derivePalette", "path": "src/theme" }'}
              labels={copyLabels}
            >
              {'{\n  "query": "derivePalette",\n  "path": "src/theme"\n}'}
            </ToolCallSection>
            {answered && turn.stoppedAt !== "tool" && (
              <ToolCallSection title={texts.result} labels={copyLabels}>
                {"src/theme/palette.ts:42\nsrc/theme/bundledThemes.ts:18"}
              </ToolCallSection>
            )}
          </ToolCall>
        )}
        {answered && (
          <MessageContent variant="plain">
            {/* @bodyshell-example response-stream */}
            <ResponseStream
              aria-live="off"
              text={answer}
              status={turn.stage === "streaming" ? "streaming" : "complete"}
            />
            {/* @bodyshell-example-end */}
          </MessageContent>
        )}
        {turn.stage === "complete" && (
          <MessageFooter className="duration-300 animate-in fade-in">
            {/* @bodyshell-example message-actions */}
            <MessageActions label={texts.conversation.answerActions}>
              <MessageCopyAction text={answer} labels={copyLabels} />
              <MessageAction label={texts.conversation.regenerate} onClick={onRetry}>
                <RotateCwIcon />
              </MessageAction>
              <MessageFeedback value={feedback} onValueChange={setFeedback} labels={feedbackLabels} />
            </MessageActions>
            {/* @bodyshell-example-end */}
          </MessageFooter>
        )}
      </MessageBody>
    </Message>
  );
}

function Conversation() {
  const { t } = useI18n();
  const thread = useId();
  const messageId = (id: number) => `${thread}-question-${id}`;
  const backToMessage = (id: number) => {
    const message = document.getElementById(messageId(id));
    message?.scrollIntoView({ block: "center", behavior: "instant" });
    message?.focus({ preventScroll: true });
  };
  const { context: contextLabels, prompt: promptLabels, scroller: scrollerLabels } = t.ui;
  const texts = t.gallery.agentsDemo;
  const length = texts.conversation.answer.length;
  const models: ReadonlyArray<PromptModel> = [
    {
      value: "balanced",
      label: texts.conversation.models.balanced,
      description: texts.conversation.models.balancedHint,
    },
    {
      value: "thorough",
      label: texts.conversation.models.thorough,
      description: texts.conversation.models.thoroughHint,
    },
  ];
  const actions: ReadonlyArray<PromptAction> = [
    { value: "file", label: texts.conversation.actions.file, icon: <PaperclipIcon /> },
    { value: "image", label: texts.conversation.actions.image, icon: <ImageIcon /> },
    { value: "web", label: texts.conversation.actions.web, icon: <GlobeIcon /> },
  ];
  const [turns, setTurns] = useState<ReadonlyArray<Turn>>([
    { id: 0, question: null, stage: "complete", shown: Number.POSITIVE_INFINITY, seconds: 2 },
  ]);
  const live = turns[turns.length - 1];
  const liveId = live?.id;
  const stage = live?.stage;
  const busy = stage !== undefined && stage !== "complete";

  // The script: think, call a tool, write the answer a few letters at a time.
  useEffect(() => {
    if (liveId === undefined || stage === undefined || stage === "complete") return;
    const patch = (change: (turn: Turn) => Turn) =>
      setTurns((all) => all.map((turn) => (turn.id === liveId ? change(turn) : turn)));
    if (stage === "streaming") {
      const id = window.setInterval(
        () =>
          patch((turn) =>
            turn.shown + 4 >= length
              ? { ...turn, shown: Number.POSITIVE_INFINITY, stage: "complete" }
              : { ...turn, shown: turn.shown + 4 },
          ),
        40,
      );
      return () => window.clearInterval(id);
    }
    const next: Stage = stage === "thinking" ? "tool" : "streaming";
    const id = window.setTimeout(() => patch((turn) => ({ ...turn, stage: next })), stage === "thinking" ? 2400 : 1400);
    return () => window.clearTimeout(id);
  }, [liveId, stage, length]);

  const ask = (question: string) =>
    setTurns((all) => [...all, { id: all.length, question, stage: "thinking", shown: 0 }]);

  return (
    <Section title={texts.sections.conversation}>
      <p className="text-sm text-muted-foreground">{texts.conversation.intro}</p>
      <div className="flex h-[34rem] flex-col overflow-hidden rounded-xl border bg-background">
        {/* @bodyshell-example message-scroller */}
        <MessageScroller
          labels={scrollerLabels}
          announcement={live?.id ? texts.conversation.milestones[live.stoppedAt ? "stopped" : live.stage] : ""}
          className="flex-1"
        >
          {turns.map((turn) => (
            <div key={turn.id} className="flex flex-col gap-4">
              <Message
                id={messageId(turn.id)}
                from="user"
                tabIndex={-1}
                className="rounded-lg focus:ring-2 focus:ring-ring"
                animateIn={turn.seconds === undefined}
              >
                <MessageBody>
                  <MessageContent>{turn.question ?? texts.conversation.question}</MessageContent>
                </MessageBody>
              </Message>
              <AssistantTurn
                turn={turn}
                onRetry={() =>
                  setTurns((all) =>
                    all.map((entry) =>
                      entry.id === turn.id && entry.id === liveId
                        ? { id: entry.id, question: entry.question, stage: "thinking", shown: 0 }
                        : entry,
                    ),
                  )
                }
              />
            </div>
          ))}
        </MessageScroller>
        {/* @bodyshell-example-end */}
        <div className="grid gap-2 border-t p-3">
          {/* @bodyshell-example suggestions */}
          {!busy && (
            <Suggestions label={texts.conversation.suggested} className="duration-300 animate-in fade-in">
              {texts.conversation.followUps.map((text) => (
                <Suggestion key={text} onClick={() => ask(text)}>
                  {text}
                </Suggestion>
              ))}
            </Suggestions>
          )}
          {/* @bodyshell-example-end */}
          {/* @bodyshell-example prompt-input */}
          <PromptInput
            placeholder={texts.conversation.placeholder}
            models={models}
            actions={actions}
            loading={busy}
            onSubmit={ask}
            onStop={() =>
              setTurns((all) =>
                all.map((turn) => (turn.id === liveId ? { ...turn, stoppedAt: turn.stage, stage: "complete" } : turn)),
              )
            }
            toolbar={
              <ContextMeter segments={contextOf(texts.context, TOKENS)} limit={200_000} labels={contextLabels} />
            }
            labels={promptLabels}
          />
          {/* @bodyshell-example-end */}
        </div>
      </div>
      {/* @bodyshell-example run-activity */}
      {turns.map(
        (turn) =>
          turn.stage !== "thinking" &&
          turn.stoppedAt !== "thinking" && (
            <RunActivity
              key={turn.id}
              title={texts.run.title(turn.id + 1)}
              {...(turn.stage === "tool" || turn.stoppedAt === "tool" ? {} : { duration: texts.seconds(1.4) })}
              status={turn.stage === "tool" ? "working" : "complete"}
              tasks={tasksFor(turn, texts)}
              labels={{ ...t.ui.runActivity, ...t.ui.toolCall, ...t.ui.toolError, ...t.ui.copy, result: texts.result }}
              onReturn={() => backToMessage(turn.id)}
            />
          ),
      )}
      {/* @bodyshell-example-end */}
    </Section>
  );
}

function Messages() {
  const { t } = useI18n();
  const typingLabels = t.ui.typing;
  const texts = t.gallery.agentsDemo;
  return (
    <Section title={texts.sections.messages}>
      <div className="grid gap-3">
        {/* @bodyshell-example message */}
        <Message from="user">
          <MessageBody>
            <MessageContent variant="solid">{texts.messages.question}</MessageContent>
            <MessageFooter>10:41</MessageFooter>
          </MessageBody>
        </Message>
        <Message from="assistant">
          <MessageAvatar>
            <Avatar size="sm">
              <AvatarFallback>AT</AvatarFallback>
            </Avatar>
          </MessageAvatar>
          <MessageBody>
            <MessageHeader>
              <strong>{texts.messages.assistant}</strong>
              <span>10:42</span>
            </MessageHeader>
            <MessageContent>{texts.messages.summary}</MessageContent>
            <MessageContent variant="outline">{texts.messages.outline}</MessageContent>
            <MessageContent variant="destructive">{texts.messages.failed}</MessageContent>
          </MessageBody>
        </Message>
        {/* @bodyshell-example-end */}
        <Message from="assistant">
          <MessageAvatar>
            <Avatar size="sm">
              <AvatarFallback>AT</AvatarFallback>
            </Avatar>
          </MessageAvatar>
          <MessageBody>
            <MessageContent className="text-muted-foreground">
              <MessageTyping labels={typingLabels} />
            </MessageContent>
          </MessageBody>
        </Message>
      </div>
    </Section>
  );
}

function stepsOf(texts: Texts): ReadonlyArray<ActivityItem> {
  const steps = texts.progression.steps;
  return [
    { id: "plan", kind: "thought", title: steps.plan },
    { id: "search", kind: "search", title: texts.searching(PALETTE_QUERY), detail: steps.searchDetail },
    { id: "read", kind: "read", title: steps.read, detail: "src/theme/palette.ts" },
    { id: "edit", kind: "edit", title: steps.edit, detail: "src/theme/bundledThemes.ts" },
    { id: "check", kind: "tool", title: steps.check, detail: "npm run typecheck" },
  ];
}

/** How many rows the activity log has. */
const STEP_COUNT = 5;

function Progression() {
  const { t } = useI18n();
  const { activity: activityLabels, thinking: thinkingLabels, todo: todoLabels } = t.ui;
  const texts = t.gallery.agentsDemo;
  const steps = stepsOf(texts);
  const plan = texts.progression.plan;
  const [done, setDone] = useState(false);
  const [shown, setShown] = useState(STEP_COUNT);
  const [at, setAt] = useState(2);
  const working = shown < STEP_COUNT;

  // The log replays: one more row every 900 ms, then it folds.
  useEffect(() => {
    if (!working) return;
    const id = window.setTimeout(() => setShown((now) => now + 1), 900);
    return () => window.clearTimeout(id);
  }, [working, shown]);

  const todos: ReadonlyArray<TodoItem> = plan.map((title, index) => {
    const status: TodoStatus =
      index === 3 && at > 3 ? "cancelled" : index < at ? "completed" : index === at ? "in-progress" : "pending";
    return { id: String(index), title, status, detail: texts.progression.running };
  });

  return (
    <Section title={texts.sections.progression}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-3">
          <Caption>{texts.progression.thinking}</Caption>
          <Row>
            {/* @bodyshell-example thinking-loader */}
            <ThinkingLoader phases={texts.phases} loop done={done} labels={thinkingLabels} />
            {/* @bodyshell-example-end */}
            <Button size="xs" variant="ghost" onClick={() => setDone((now) => !now)}>
              {done ? texts.progression.restart : texts.progression.finish}
            </Button>
          </Row>
          <div className="flex items-center justify-between gap-2">
            <Caption>{texts.progression.activity}</Caption>
            <Button size="xs" variant="ghost" disabled={working} onClick={() => setShown(0)}>
              {texts.progression.replay}
            </Button>
          </div>
          {/* @bodyshell-example agent-activity */}
          <AgentActivity
            items={steps.slice(0, shown)}
            status={working ? "working" : "complete"}
            duration={5}
            labels={activityLabels}
          />
          {/* @bodyshell-example-end */}
        </div>
        <div className="grid content-start gap-3">
          <div className="flex items-center justify-between gap-2">
            <Caption>{texts.progression.taskPlan}</Caption>
            <Button size="xs" variant="ghost" onClick={() => setAt((now) => (now >= plan.length ? 0 : now + 1))}>
              {at >= plan.length ? texts.progression.startOver : texts.progression.nextTask}
            </Button>
          </div>
          {/* @bodyshell-example todo-list */}
          <TodoList title={texts.progression.planTitle} items={todos} labels={todoLabels} />
          {/* @bodyshell-example-end */}
        </div>
      </div>
    </Section>
  );
}

function Tools() {
  const { t } = useI18n();
  const { approval: approvalLabels, copy: copyLabels, toolCall: toolCallLabels, toolError: toolErrorLabels } = t.ui;
  const texts = t.gallery.agentsDemo;
  const [fetchStatus, setFetchStatus] = useState<ToolCallStatus>("error");
  const [approval, setApproval] = useState<ApprovalStatus>("pending");

  // A retry runs for a moment, then succeeds.
  useEffect(() => {
    if (fetchStatus !== "running") return;
    const id = window.setTimeout(() => setFetchStatus("success"), 1500);
    return () => window.clearTimeout(id);
  }, [fetchStatus]);

  const failed = fetchStatus === "error";
  return (
    <Section title={texts.sections.tools}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div data-agent-calls className="grid content-start gap-2">
          <div className="flex items-center justify-between gap-2">
            <Caption>{texts.tools.calls}</Caption>
            <Button size="xs" variant="ghost" disabled={failed} onClick={() => setFetchStatus("error")}>
              {texts.tools.failAgain}
            </Button>
          </div>
          <ToolCallGroup title={texts.tools.used} meta={failed ? texts.tools.metaFailed : texts.tools.metaDone}>
            {/* @bodyshell-example tool-call */}
            <ToolCall
              name="search_web"
              summary={texts.searching(WEB_QUERY)}
              icon={<SearchIcon />}
              status="success"
              duration={texts.seconds(1.5)}
              labels={toolCallLabels}
            >
              <ToolCallSection
                title={texts.arguments}
                copyText={'{ "query": "WCAG text contrast" }'}
                labels={copyLabels}
              >
                {'{\n  "query": "WCAG text contrast"\n}'}
              </ToolCallSection>
              <ToolCallSection title={texts.result} labels={copyLabels}>
                {texts.tools.webResult}
              </ToolCallSection>
            </ToolCall>
            {/* @bodyshell-example-end */}
            <ToolCall
              name="fetch_page"
              summary={texts.tools.reading(PAGE)}
              icon={<GlobeIcon />}
              status={fetchStatus}
              {...(fetchStatus === "running" ? {} : { duration: texts.seconds(failed ? 8 : 1.4) })}
              defaultOpen
              labels={toolCallLabels}
            >
              {failed && (
                <ToolCallError onRetry={() => setFetchStatus("running")} labels={toolErrorLabels}>
                  {texts.tools.timeout}
                </ToolCallError>
              )}
              <ToolCallSection
                title={texts.arguments}
                copyText={'{ "url": "https://example.org/contrast" }'}
                labels={copyLabels}
              >
                {'{\n  "url": "https://example.org/contrast"\n}'}
              </ToolCallSection>
            </ToolCall>
          </ToolCallGroup>
        </div>
        <div
          data-agent-request={approval}
          tabIndex={-1}
          role="group"
          aria-label={texts.tools.permission}
          className="grid content-start gap-2 rounded-lg focus:ring-2 focus:ring-ring"
        >
          <div className="flex items-center justify-between gap-2">
            <Caption>{texts.tools.permission}</Caption>
            <Button size="xs" variant="ghost" disabled={approval === "pending"} onClick={() => setApproval("pending")}>
              {texts.tools.askAgain}
            </Button>
          </div>
          {/* @bodyshell-example tool-approval */}
          <ToolApproval
            tool="run_command"
            title={texts.tools.approvalTitle}
            description={texts.tools.approvalText}
            parameters={[
              { label: texts.tools.command, value: "npm run typecheck" },
              { label: texts.tools.folder, value: "~/projects/lighthouse" },
            ]}
            risk="low"
            status={approval}
            onApprove={() => setApproval("approved")}
            onAlwaysAllow={() => setApproval("approved")}
            onDeny={() => setApproval("denied")}
            labels={approvalLabels}
          />
          {/* @bodyshell-example-end */}
        </div>
      </div>
    </Section>
  );
}

const SAMPLE = `import { derivePalette, type Palette } from "./palette.ts";

// Two colours are enough: the background and the accent.
export const dusk = derivePalette("dark", "#1b1d2a", "#e8a35c");
export const dawn = derivePalette("light", "#fbf7f1", "#b4541f");

export function register(themes: Map<string, Palette>): number {
  themes.set("dusk", dusk);
  themes.set("dawn", dawn);
  return themes.size;
}`;

const DIFF: ReadonlyArray<DiffLine> = [
  { type: "context", oldLine: 16, newLine: 16, content: "const SPECS: ReadonlyArray<ThemeSpec> = [" },
  {
    type: "context",
    oldLine: 17,
    newLine: 17,
    content: '  { id: "nord", appearance: "dark", background: "#2e3440" },',
  },
  { type: "removed", oldLine: 18, content: '  { id: "dusk", appearance: "dark", background: "#20222e" },' },
  {
    type: "added",
    newLine: 18,
    content: '  { id: "dusk", appearance: "dark", background: "#1b1d2a", accent: "#e8a35c" },',
  },
  {
    type: "added",
    newLine: 19,
    content: '  { id: "dawn", appearance: "light", background: "#fbf7f1", accent: "#b4541f" },',
  },
  { type: "context", oldLine: 19, newLine: 20, content: "];" },
];

function Code() {
  const { t } = useI18n();
  const { code: codeLabels, diff: diffLabels } = t.ui;
  const texts = t.gallery.agentsDemo;
  const [written, setWritten] = useState(SAMPLE.length);
  const writing = written < SAMPLE.length;

  // The code replays as a model would write it, a few letters at a time.
  useEffect(() => {
    if (!writing) return;
    const id = window.setTimeout(() => setWritten((now) => Math.min(now + 9, SAMPLE.length)), 40);
    return () => window.clearTimeout(id);
  }, [writing, written]);

  return (
    <Section title={texts.sections.code}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid min-w-0 content-start gap-2">
          <div className="flex items-center justify-between gap-2">
            <Caption>{texts.code.block}</Caption>
            <Button size="xs" variant="ghost" disabled={writing} onClick={() => setWritten(0)}>
              {texts.code.replay}
            </Button>
          </div>
          {/* @bodyshell-example code-block */}
          <CodeBlock
            code={SAMPLE.slice(0, written)}
            language="ts"
            filename="src/theme/custom.ts"
            highlightLines={[4, 5]}
            status={writing ? "streaming" : "complete"}
            labels={codeLabels}
          />
          {/* @bodyshell-example-end */}
        </div>
        <div className="grid min-w-0 content-start gap-2">
          <Caption>{texts.code.change}</Caption>
          {/* @bodyshell-example file-diff */}
          <FileDiff file="src/theme/bundledThemes.ts" lines={DIFF} labels={diffLabels} />
          {/* @bodyshell-example-end */}
          <CodeBlock
            code={'{\n  "name": "lighthouse",\n  "private": true,\n  "port": 5173\n}'}
            language="json"
            showLineNumbers={false}
            labels={codeLabels}
          />
        </div>
      </div>
    </Section>
  );
}

function sourcesOf(texts: Texts["evidence"]["sources"]): ReadonlyArray<CitationSource> {
  return [
    { id: "wcag", title: texts.wcag, url: "https://example.org/wcag/contrast" },
    { id: "oklch", title: texts.oklch, url: "https://example.org/colours/oklch" },
    { id: "motion", title: texts.motion, url: "https://example.org/motion" },
  ];
}

const answerFiles = [
  { id: "theme", name: "theme.md", tokens: 320 },
  { id: "layout", name: "layout.md", tokens: 160 },
];

function AnswerDemo() {
  const { t } = useI18n();
  const texts = t.gallery.agentsDemo.answerDemo;
  const [files, setFiles] = useState(answerFiles);
  const [reported, setReported] = useState(true);
  return (
    <Section title={texts.title}>
      {/* @bodyshell-example answer-context */}
      <AnswerContext
        model={texts.model}
        limit={4096}
        measured={reported ? 1138 : null}
        historyEstimate={920}
        citations={[
          { id: "radius", claim: texts.first, file: "theme.md", line: 7, excerpt: texts.firstExcerpt },
          { id: "sidebar", claim: texts.second, file: "layout.md", line: 18, excerpt: texts.secondExcerpt },
        ]}
        attachments={files}
        onRemove={(id) => setFiles((current) => current.filter((file) => file.id !== id))}
        labels={{ ...t.ui.answerContext, attachments: t.ui.attachments, meter: t.ui.context }}
      />
      {/* @bodyshell-example-end */}
      <Row>
        <Button size="sm" variant="outline" onClick={() => setReported(!reported)}>
          {reported ? texts.hide : texts.show}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={files.length === answerFiles.length}
          onClick={() => setFiles(answerFiles)}
        >
          {texts.restore}
        </Button>
      </Row>
    </Section>
  );
}

function Evidence() {
  const { t } = useI18n();
  const contextLabels = t.ui.context;
  const texts = t.gallery.agentsDemo;
  const sources = sourcesOf(texts.evidence.sources);
  const [tokens, setTokens] = useState<Readonly<Record<keyof typeof TOKENS, number>>>(TOKENS);
  const segments = contextOf(texts.context, tokens);
  const [compacting, setCompacting] = useState(false);

  // Compacting takes a moment, then the conversation's share shrinks.
  useEffect(() => {
    if (!compacting) return;
    const id = window.setTimeout(() => {
      setTokens((all) => ({ ...all, messages: 6_000 }));
      setCompacting(false);
    }, 1400);
    return () => window.clearTimeout(id);
  }, [compacting]);

  return (
    <Section title={texts.sections.evidence}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>{texts.evidence.citations}</Caption>
          {/* @bodyshell-example citations */}
          <Citations>
            <p className="text-sm leading-6">
              {texts.evidence.contrast}
              <CitationMarker
                sourceId="wcag"
                index={1}
                label={texts.evidence.source(1, sources[0]?.title ?? "")}
              />.{" "}
              {texts.evidence.oklch}
              <CitationMarker
                sourceId="oklch"
                index={2}
                label={texts.evidence.source(2, sources[1]?.title ?? "")}
              />,{" "}
              {texts.evidence.motion}
              <CitationMarker sourceId="motion" index={3} label={texts.evidence.source(3, sources[2]?.title ?? "")} />.
            </p>
            <CitationSources title={texts.evidence.sourcesTitle} sources={sources} />
          </Citations>
          {/* @bodyshell-example-end */}
        </div>
        <div className="grid content-start gap-2">
          <div className="flex items-center justify-between gap-2">
            <Caption>{texts.evidence.meter}</Caption>
            <Button size="xs" variant="ghost" onClick={() => setTokens(TOKENS)}>
              {texts.evidence.reset}
            </Button>
          </div>
          <Row>
            {/* @bodyshell-example context-meter */}
            <ContextMeter
              segments={segments}
              limit={200_000}
              onCompact={() => setCompacting(true)}
              compacting={compacting}
              labels={contextLabels}
            />
            <ContextMeter segments={segments} limit={100_000} labels={contextLabels} />
            <ContextMeter segments={segments} limit={90_000} labels={contextLabels} />
            {/* @bodyshell-example-end */}
          </Row>
          <p className="text-sm text-muted-foreground">{texts.evidence.limits}</p>
        </div>
      </div>
    </Section>
  );
}

const themeEdit: EditFile = {
  file: "src/theme/spacing.ts",
  lines: [
    { type: "removed", oldLine: 1, content: "export const radius = 4" },
    { type: "added", newLine: 1, content: "export const radius = 8" },
    { type: "removed", oldLine: 2, content: "export const gap = 6" },
    { type: "added", newLine: 2, content: "export const gap = 10" },
  ],
};
const settingsEdit: EditFile = {
  file: "src/settings.ts",
  lines: [
    { type: "removed", oldLine: 1, content: "export const compact = true" },
    { type: "added", newLine: 1, content: "export const compact = false" },
  ],
};

function editRequest(id: number, wide: boolean): EditRequest {
  return {
    conversationId: "appearance",
    branchId: "main",
    runId: "spacing",
    callId: "edit-" + id,
    tool: "edit_files",
    scope: wide ? "src/" : "src/theme/",
    proposed: wide ? [themeEdit, settingsEdit] : [themeEdit],
  };
}

function EditReview() {
  const { t } = useI18n();
  const labels = t.gallery.agentsDemo.edit;
  const [sample, setSample] = useState({ id: 1, wide: false, expired: false });
  const [result, setResult] = useState<EditResult>();
  const request = editRequest(sample.id, sample.wide);

  function renew(wide: boolean, expired = false) {
    setSample((previous) => ({ id: previous.id + 1, wide, expired }));
    setResult(undefined);
  }
  function answer(reviewed: EditRequest, choice: EditChoice) {
    if (reviewed !== request || choice !== "approved") return;
    setResult({ request: reviewed, applied: [{ ...themeEdit, lines: themeEdit.lines.slice(0, 2) }] });
  }
  return (
    <Section title={labels.title}>
      <Caption>{labels.intro}</Caption>
      <Row>
        <Button size="sm" variant="outline" onClick={() => renew(!sample.wide)}>
          {sample.wide ? labels.narrow : labels.widen}
        </Button>
        <Button size="sm" variant="outline" onClick={() => renew(sample.wide, true)}>
          {labels.expired}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => renew(sample.wide)}>
          {labels.renew}
        </Button>
      </Row>
      {/* @bodyshell-example edit-approval */}
      <EditApproval
        title={labels.question}
        request={request}
        expired={sample.expired}
        risk="medium"
        result={result}
        onDecision={answer}
        labels={{ ...t.ui.editApproval, approval: t.ui.approval, diff: t.ui.diff, call: t.ui.toolCall }}
      />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

const keys = ["Mod", "K"];

function AgentPalette() {
  const { t } = useI18n();
  const labels = t.gallery.agentsDemo.actions;
  const [catalog, setCatalog] = useState<ReturnType<typeof agentCommands>>();
  const [open, setOpen] = useState(false);
  const cancel = useRef<() => void>(() => {});
  const show = useCallback(() => {
    cancel.current();
    setCatalog(agentCommands(labels));
    setOpen(true);
  }, [labels]);
  useEffect(() => {
    const remove = shortcuts.add({
      layer: open ? "dialog" : "page",
      claims: (input) => sameShortcut(input, keys),
      run: () => {
        if (open) setOpen(false);
        else show();
        return true;
      },
    });
    return remove;
  }, [open, show]);
  useEffect(() => () => cancel.current(), []);
  return (
    <Row>
      <Button variant="outline" onClick={show}>
        {labels.title} <kbd>{shortcutText(keys)}</kbd>
      </Button>
      {catalog && (
        <CommandPalette
          open={open}
          groups={catalog.groups("agent")}
          labels={{ ...t.ui.commandPalette, title: labels.title }}
          onOpenChange={setOpen}
          onSelect={(id) => {
            cancel.current = afterPalette(() => catalog.run("agent", "palette", id));
          }}
        />
      )}
    </Row>
  );
}

export function AgentsGallery() {
  return (
    <>
      <AgentPalette />
      <Conversation />
      <Messages />
      <Progression />
      <Tools />
      <EditReview />
      <Code />
      <AnswerDemo />
      <Evidence />
    </>
  );
}
