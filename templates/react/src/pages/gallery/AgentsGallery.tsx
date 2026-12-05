// The gallery's family for AI products: a conversation that runs on a
// script (no model is called), then each component on its own, with a
// button to replay what it does over time.
import {
  GlobeIcon,
  ImageIcon,
  PaperclipIcon,
  RotateCwIcon,
  SearchIcon,
  SparklesIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { type ActivityItem, AgentActivity } from "../../components/ui/agent-activity.tsx";
import { Avatar, AvatarFallback } from "../../components/ui/avatar.tsx";
import { Button } from "../../components/ui/button.tsx";
import {
  CitationMarker,
  Citations,
  type CitationSource,
  CitationSources,
} from "../../components/ui/citations.tsx";
import { CodeBlock } from "../../components/ui/code-block.tsx";
import { ContextMeter, type ContextSegment } from "../../components/ui/context-meter.tsx";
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
import {
  type PromptAction,
  PromptInput,
  type PromptModel,
} from "../../components/ui/prompt-input.tsx";
import { ResponseStream } from "../../components/ui/response-stream.tsx";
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
import { useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

const MODELS: ReadonlyArray<PromptModel> = [
  { value: "balanced", label: "Balanced", description: "Fast, for everyday work" },
  { value: "thorough", label: "Thorough", description: "Slower, reasons more" },
];

const ACTIONS: ReadonlyArray<PromptAction> = [
  { value: "file", label: "Attach a file", icon: <PaperclipIcon /> },
  { value: "image", label: "Add an image", icon: <ImageIcon /> },
  { value: "web", label: "Search the web", icon: <GlobeIcon /> },
];

const QUESTION = "How do I add a dark theme to the app?";

const ANSWER = `A theme fits in two colours: the background and the accent. The derivePalette function derives every other one from them and keeps text readable on each surface.

Add an entry to SPECS in src/theme/bundledThemes.ts, then choose the theme in Settings, Appearance. The change fades in, unless the system asks to reduce motion.`;

const FOLLOW_UPS = ["Change the font", "Turn on the veil", "Rename the app"] as const;

const PHASES = ["Thinking", "Reading the project", "Writing the answer"] as const;

const CONTEXT: ReadonlyArray<ContextSegment> = [
  { key: "system", label: "Instructions", tokens: 6_200 },
  { key: "files", label: "Attached files", tokens: 41_000 },
  { key: "messages", label: "Conversation", tokens: 28_500 },
  { key: "tools", label: "Tool results", tokens: 12_300 },
];

type Stage = "thinking" | "tool" | "streaming" | "complete";

interface Turn {
  readonly id: number;
  readonly question: string;
  readonly stage: Stage;
  /** How much of the answer has arrived, in characters. */
  readonly shown: number;
  /** Seconds of thought, for a turn that was over before the page opened. */
  readonly seconds?: number;
}

function AssistantTurn({
  turn,
  onRetry,
}: {
  readonly turn: Turn;
  readonly onRetry: () => void;
}) {
  const { copy: copyLabels, feedback: feedbackLabels, thinking: thinkingLabels, toolCall: toolCallLabels } = useI18n().t.ui;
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
          phases={PHASES}
          interval={800}
          done={turn.stage !== "thinking"}
          {...(turn.seconds === undefined ? {} : { duration: turn.seconds })}
          labels={thinkingLabels}
        />
        {turn.stage !== "thinking" && (
          <ToolCall
            name="search_files"
            summary="Searching for “derivePalette” in src/theme"
            icon={<SearchIcon />}
            status={turn.stage === "tool" ? "running" : "success"}
            {...(turn.stage === "tool" ? {} : { duration: "1.4 s" })}
            labels={toolCallLabels}
            className="animate-rise"
          >
            <ToolCallSection
              title="Arguments"
              copyText={'{ "query": "derivePalette", "path": "src/theme" }'}
              labels={copyLabels}
            >
              {'{\n  "query": "derivePalette",\n  "path": "src/theme"\n}'}
            </ToolCallSection>
            <ToolCallSection title="Result" labels={copyLabels}>
              {"src/theme/palette.ts:42\nsrc/theme/bundledThemes.ts:18"}
            </ToolCallSection>
          </ToolCall>
        )}
        {answered && (
          <MessageContent variant="plain">
            {/* @bodyshell-example response-stream */}
            <ResponseStream
              text={ANSWER.slice(0, turn.shown)}
              status={turn.stage === "streaming" ? "streaming" : "complete"}
            />
            {/* @bodyshell-example-end */}
          </MessageContent>
        )}
        {turn.stage === "complete" && (
          <MessageFooter className="duration-300 animate-in fade-in">
            {/* @bodyshell-example message-actions */}
            <MessageActions label="Answer actions">
              <MessageCopyAction text={ANSWER.slice(0, turn.shown)} labels={copyLabels} />
              <MessageAction label="Regenerate" onClick={onRetry}>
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
  const { context: contextLabels, prompt: promptLabels, scroller: scrollerLabels } = useI18n().t.ui;
  const [turns, setTurns] = useState<ReadonlyArray<Turn>>([
    { id: 0, question: QUESTION, stage: "complete", shown: ANSWER.length, seconds: 2 },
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
            turn.shown + 4 >= ANSWER.length
              ? { ...turn, shown: ANSWER.length, stage: "complete" }
              : { ...turn, shown: turn.shown + 4 },
          ),
        40,
      );
      return () => window.clearInterval(id);
    }
    const next: Stage = stage === "thinking" ? "tool" : "streaming";
    const id = window.setTimeout(
      () => patch((turn) => ({ ...turn, stage: next })),
      stage === "thinking" ? 2400 : 1400,
    );
    return () => window.clearTimeout(id);
  }, [liveId, stage]);

  const ask = (question: string) =>
    setTurns((all) => [...all, { id: all.length, question, stage: "thinking", shown: 0 }]);

  return (
    <Section title="Conversation">
      <p className="text-sm text-muted-foreground">
        A conversation played by a script: no model is called. Send a message to see the
        thinking, the tool call and then the answer arrive.
      </p>
      <div className="flex h-[34rem] flex-col overflow-hidden rounded-xl border bg-background">
        {/* @bodyshell-example message-scroller */}
        <MessageScroller labels={scrollerLabels} className="flex-1">
          {turns.map((turn) => (
            <div key={turn.id} className="flex flex-col gap-4">
              <Message from="user" animateIn={turn.seconds === undefined}>
                <MessageBody>
                  <MessageContent>{turn.question}</MessageContent>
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
            <Suggestions label="Suggested questions" className="duration-300 animate-in fade-in">
              {FOLLOW_UPS.map((text) => (
                <Suggestion key={text} onClick={() => ask(text)}>
                  {text}
                </Suggestion>
              ))}
            </Suggestions>
          )}
          {/* @bodyshell-example-end */}
          {/* @bodyshell-example prompt-input */}
          <PromptInput
            placeholder="Ask a question…"
            models={MODELS}
            actions={ACTIONS}
            loading={busy}
            onSubmit={ask}
            onStop={() =>
              setTurns((all) =>
                all.map((turn) => (turn.id === liveId ? { ...turn, stage: "complete" } : turn)),
              )
            }
            toolbar={<ContextMeter segments={CONTEXT} limit={200_000} labels={contextLabels} />}
            labels={promptLabels}
          />
          {/* @bodyshell-example-end */}
        </div>
      </div>
    </Section>
  );
}

function Messages() {
  const { typing: typingLabels } = useI18n().t.ui;
  return (
    <Section title="Messages">
      <div className="grid gap-3">
        {/* @bodyshell-example message */}
        <Message from="user">
          <MessageBody>
            <MessageContent variant="solid">Can you sum up this morning's meeting?</MessageContent>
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
              <strong>Bodyshell</strong>
              <span>10:42</span>
            </MessageHeader>
            <MessageContent>Three decisions: the dark theme ships on Monday, the sidebar keeps its width, and the veil stays off by default.</MessageContent>
            <MessageContent variant="outline">A bordered bubble, for a note or a quote.</MessageContent>
            <MessageContent variant="destructive">The answer could not be generated. Try again in a moment.</MessageContent>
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

const STEPS: ReadonlyArray<ActivityItem> = [
  { id: "plan", kind: "thought", title: "The theme is set in src/theme." },
  { id: "search", kind: "search", title: "Searching for “derivePalette”", detail: "2 files found" },
  { id: "read", kind: "read", title: "Reading palette.ts", detail: "src/theme/palette.ts" },
  { id: "edit", kind: "edit", title: "Adding the theme to SPECS", detail: "src/theme/bundledThemes.ts" },
  { id: "check", kind: "tool", title: "Checking types", detail: "npm run typecheck" },
];

const PLAN = [
  "Read the theme tokens",
  "Derive the dark palette",
  "Add the theme to the list",
  "Check the contrasts",
  "Document it in the README",
] as const;

function Progression() {
  const { activity: activityLabels, thinking: thinkingLabels, todo: todoLabels } = useI18n().t.ui;
  const [done, setDone] = useState(false);
  const [shown, setShown] = useState(STEPS.length);
  const [at, setAt] = useState(2);
  const working = shown < STEPS.length;

  // The log replays: one more row every 900 ms, then it folds.
  useEffect(() => {
    if (!working) return;
    const id = window.setTimeout(() => setShown((now) => now + 1), 900);
    return () => window.clearTimeout(id);
  }, [working, shown]);

  const todos: ReadonlyArray<TodoItem> = PLAN.map((title, index) => {
    const status: TodoStatus =
      index === 3 && at > 3 ? "cancelled" : index < at ? "completed" : index === at ? "in-progress" : "pending";
    return { id: title, title, status, detail: "Running for a few seconds" };
  });

  return (
    <Section title="Thinking and plan">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-3">
          <Caption>Thinking indicator</Caption>
          <Row>
            {/* @bodyshell-example thinking-loader */}
            <ThinkingLoader phases={PHASES} loop done={done} labels={thinkingLabels} />
            {/* @bodyshell-example-end */}
            <Button size="xs" variant="ghost" onClick={() => setDone((now) => !now)}>
              {done ? "Restart" : "Finish"}
            </Button>
          </Row>
          <div className="flex items-center justify-between gap-2">
            <Caption>Agent activity</Caption>
            <Button size="xs" variant="ghost" disabled={working} onClick={() => setShown(0)}>
              Replay
            </Button>
          </div>
          {/* @bodyshell-example agent-activity */}
          <AgentActivity
            items={STEPS.slice(0, shown)}
            status={working ? "working" : "complete"}
            duration={5}
            labels={activityLabels}
          />
          {/* @bodyshell-example-end */}
        </div>
        <div className="grid content-start gap-3">
          <div className="flex items-center justify-between gap-2">
            <Caption>Task plan</Caption>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => setAt((now) => (now >= PLAN.length ? 0 : now + 1))}
            >
              {at >= PLAN.length ? "Start over" : "Next task"}
            </Button>
          </div>
          {/* @bodyshell-example todo-list */}
          <TodoList title="Add a dark theme" items={todos} labels={todoLabels} />
          {/* @bodyshell-example-end */}
        </div>
      </div>
    </Section>
  );
}

function Tools() {
  const { approval: approvalLabels, copy: copyLabels, toolCall: toolCallLabels, toolError: toolErrorLabels } = useI18n().t.ui;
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
    <Section title="Tools and permissions">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <div className="flex items-center justify-between gap-2">
            <Caption>Tool calls</Caption>
            <Button size="xs" variant="ghost" disabled={failed} onClick={() => setFetchStatus("error")}>
              Fail again
            </Button>
          </div>
          <ToolCallGroup
            title="2 tools used"
            meta={failed ? "· 1 failed · 9.5 s" : "· 2.9 s"}
          >
            {/* @bodyshell-example tool-call */}
            <ToolCall
              name="search_web"
              summary="Searching for “WCAG text contrast”"
              icon={<SearchIcon />}
              status="success"
              duration="1.5 s"
              labels={toolCallLabels}
            >
              <ToolCallSection
                title="Arguments"
                copyText={'{ "query": "WCAG text contrast" }'}
                labels={copyLabels}
              >
                {'{\n  "query": "WCAG text contrast"\n}'}
              </ToolCallSection>
              <ToolCallSection title="Result" labels={copyLabels}>
                {"3 pages found\n1. Understanding success criterion 1.4.3\n2. Computing a contrast ratio"}
              </ToolCallSection>
            </ToolCall>
            {/* @bodyshell-example-end */}
            <ToolCall
              name="fetch_page"
              summary="Reading example.org/contrast"
              icon={<GlobeIcon />}
              status={fetchStatus}
              {...(fetchStatus === "running" ? {} : { duration: failed ? "8 s" : "1.4 s" })}
              defaultOpen
              labels={toolCallLabels}
            >
              {failed && (
                <ToolCallError onRetry={() => setFetchStatus("running")} labels={toolErrorLabels}>
                  The page did not answer after 8 seconds.
                </ToolCallError>
              )}
              <ToolCallSection
                title="Arguments"
                copyText={'{ "url": "https://example.org/contrast" }'}
                labels={copyLabels}
              >
                {'{\n  "url": "https://example.org/contrast"\n}'}
              </ToolCallSection>
            </ToolCall>
          </ToolCallGroup>
        </div>
        <div className="grid content-start gap-2">
          <div className="flex items-center justify-between gap-2">
            <Caption>Permission request</Caption>
            <Button
              size="xs"
              variant="ghost"
              disabled={approval === "pending"}
              onClick={() => setApproval("pending")}
            >
              Ask again
            </Button>
          </div>
          {/* @bodyshell-example tool-approval */}
          <ToolApproval
            tool="run_command"
            title="Run the type check"
            description="The agent wants to run a command in the project folder."
            parameters={[
              { label: "Command", value: "npm run typecheck" },
              { label: "Folder", value: "~/projects/bodyshell" },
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
  { type: "context", oldLine: 17, newLine: 17, content: '  { id: "nord", appearance: "dark", background: "#2e3440" },' },
  { type: "removed", oldLine: 18, content: '  { id: "dusk", appearance: "dark", background: "#20222e" },' },
  { type: "added", newLine: 18, content: '  { id: "dusk", appearance: "dark", background: "#1b1d2a", accent: "#e8a35c" },' },
  { type: "added", newLine: 19, content: '  { id: "dawn", appearance: "light", background: "#fbf7f1", accent: "#b4541f" },' },
  { type: "context", oldLine: 19, newLine: 20, content: "];" },
];

function Code() {
  const { code: codeLabels, diff: diffLabels } = useI18n().t.ui;
  const [written, setWritten] = useState(SAMPLE.length);
  const writing = written < SAMPLE.length;

  // The code replays as a model would write it, a few letters at a time.
  useEffect(() => {
    if (!writing) return;
    const id = window.setTimeout(() => setWritten((now) => Math.min(now + 9, SAMPLE.length)), 40);
    return () => window.clearTimeout(id);
  }, [writing, written]);

  return (
    <Section title="Code and changes">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid min-w-0 content-start gap-2">
          <div className="flex items-center justify-between gap-2">
            <Caption>Code block</Caption>
            <Button size="xs" variant="ghost" disabled={writing} onClick={() => setWritten(0)}>
              Replay the writing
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
          <Caption>A file change</Caption>
          {/* @bodyshell-example file-diff */}
          <FileDiff file="src/theme/bundledThemes.ts" lines={DIFF} labels={diffLabels} />
          {/* @bodyshell-example-end */}
          <CodeBlock
            code={'{\n  "name": "bodyshell-react",\n  "private": true,\n  "port": 5173\n}'}
            language="json"
            showLineNumbers={false}
            labels={codeLabels}
          />
        </div>
      </div>
    </Section>
  );
}

const SOURCES: ReadonlyArray<CitationSource> = [
  { id: "wcag", title: "Understanding the minimum contrast criterion", url: "https://example.org/wcag/contrast" },
  { id: "oklch", title: "OKLCH, a colour space for interfaces", url: "https://example.org/colours/oklch" },
  { id: "motion", title: "Reducing motion when the system asks", url: "https://example.org/motion" },
];

function Evidence() {
  const { context: contextLabels } = useI18n().t.ui;
  const [segments, setSegments] = useState(CONTEXT);
  const [compacting, setCompacting] = useState(false);

  // Compacting takes a moment, then the conversation's share shrinks.
  useEffect(() => {
    if (!compacting) return;
    const id = window.setTimeout(() => {
      setSegments((all) =>
        all.map((segment) =>
          segment.key === "messages" ? { ...segment, tokens: 6_000 } : segment,
        ),
      );
      setCompacting(false);
    }, 1400);
    return () => window.clearTimeout(id);
  }, [compacting]);

  return (
    <Section title="Sources and context">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>Citations</Caption>
          {/* @bodyshell-example citations */}
          <Citations>
            <p className="text-sm leading-6">
              Body text needs a contrast of at least 4.5 to 1
              <CitationMarker sourceId="wcag" index={1} label={`Source 1: ${SOURCES[0]?.title ?? ""}`} />.
              Colours in OKLCH keep the same perceived lightness from one hue to the next
              <CitationMarker sourceId="oklch" index={2} label={`Source 2: ${SOURCES[1]?.title ?? ""}`} />,
              and animations fade out when the system asks
              <CitationMarker sourceId="motion" index={3} label={`Source 3: ${SOURCES[2]?.title ?? ""}`} />.
            </p>
            <CitationSources title="Sources" sources={SOURCES} />
          </Citations>
          {/* @bodyshell-example-end */}
        </div>
        <div className="grid content-start gap-2">
          <div className="flex items-center justify-between gap-2">
            <Caption>Context meter</Caption>
            <Button size="xs" variant="ghost" onClick={() => setSegments(CONTEXT)}>
              Reset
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
          <p className="text-sm text-muted-foreground">
            The same conversation against three limits: the ring warns at 80%, then alerts at
            95%. A press opens the details.
          </p>
        </div>
      </div>
    </Section>
  );
}

export function AgentsGallery() {
  return (
    <>
      <Conversation />
      <Messages />
      <Progression />
      <Tools />
      <Code />
      <Evidence />
    </>
  );
}
