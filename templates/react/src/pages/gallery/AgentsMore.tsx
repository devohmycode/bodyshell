// More of the gallery's family for AI products: what goes with a message
// (model, files, queue), what a reply carries (reasoning, versions,
// checkpoints), what a run leaves (terminal, files, failures, tests) and
// the questions an agent asks. Everything runs on a script.
import { PaperclipIcon, RotateCwIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { type AttachmentData, Attachments } from "../../components/ui/attachments.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Checkpoint } from "../../components/ui/checkpoint.tsx";
import { FileTree, type FileTreeNode } from "../../components/ui/file-tree.tsx";
import { Message, MessageBody, MessageContent, MessageFooter } from "../../components/ui/message.tsx";
import { MessageBranches } from "../../components/ui/message-branches.tsx";
import { MessageQueue, type QueuedMessage } from "../../components/ui/message-queue.tsx";
import { type EffortOption, type ModelOption, ModelSelector } from "../../components/ui/model-selector.tsx";
import { type QuestionOption, Questionnaire } from "../../components/ui/questionnaire.tsx";
import { Reasoning } from "../../components/ui/reasoning.tsx";
import { ReplySession } from "../../components/ui/reply-session.tsx";
import { StackTrace } from "../../components/ui/stack-trace.tsx";
import { Terminal, type TerminalStatus } from "../../components/ui/terminal.tsx";
import { TestResults, type TestSuite } from "../../components/ui/test-results.tsx";
import { type Messages, useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

type Texts = Messages["gallery"]["agentsDemo"];

// The models keep their product names in every language; what they are good at comes from the messages.
function modelsOf(texts: Texts["composer"]): ReadonlyArray<ModelOption> {
  const about = texts.models;
  return [
    { id: "claude-opus", label: "Claude Opus", provider: "anthropic", description: about.opus, tag: "200 k" },
    { id: "claude-sonnet", label: "Claude Sonnet", provider: "anthropic", description: about.sonnet, tag: "200 k" },
    { id: "claude-haiku", label: "Claude Haiku", provider: "anthropic", description: about.haiku, tag: "200 k" },
    { id: "gpt", label: "GPT", provider: "openai", description: about.gpt, tag: "400 k" },
    { id: "codex", label: "Codex", provider: "codex", description: about.codex, tag: "400 k" },
    { id: "gemini-pro", label: "Gemini Pro", provider: "gemini", description: about.geminiPro, tag: "1 M" },
    { id: "gemini-flash", label: "Gemini Flash", provider: "gemini", description: about.geminiFlash, tag: "1 M" },
    { id: "mistral-large", label: "Mistral Large", provider: "mistral", description: about.mistral, tag: "128 k" },
    { id: "grok", label: "Grok", provider: "grok", description: about.grok, tag: "256 k" },
    { id: "local", label: texts.localModel, provider: "ollama", description: about.local, tag: "32 k" },
  ];
}

function effortsOf(texts: Texts["composer"]["efforts"]): ReadonlyArray<EffortOption> {
  return [
    { id: "low", label: texts.low },
    { id: "medium", label: texts.medium },
    { id: "high", label: texts.high },
  ];
}

// Pictures drawn here, so that the gallery loads nothing from the network.
const picture = (from: string, to: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><circle cx="68" cy="30" r="11" fill="#fff" fill-opacity=".85"/><path d="M0 96 34 52l20 22 14-12 28 34z" fill="#fff" fill-opacity=".55"/></svg>`,
  )}`;

const SHOT = picture("#5b6ee1", "#d9508a");

function filesOf(texts: Texts["composer"]["files"]): ReadonlyArray<AttachmentData> {
  return [
    { id: "shot", ...texts.shot, type: "image/png", url: SHOT },
    { id: "spec", ...texts.spec, type: "application/pdf" },
    { id: "data", ...texts.data, type: "text/csv" },
    { id: "code", name: "palette.ts", ...texts.code },
  ];
}

const FILE_IDS: ReadonlyArray<string> = ["shot", "spec", "data", "code"];

function Composer() {
  const { t } = useI18n();
  const { attachments: attachmentsLabels, model: modelLabels, queue: queueLabels } = t.ui;
  const texts = t.gallery.agentsDemo.composer;
  const allFiles = filesOf(texts.files);
  const allQueued = queueOf(texts.queue);
  const [model, setModel] = useState("claude-sonnet");
  const [effort, setEffort] = useState("medium");
  const [kept, setKept] = useState(FILE_IDS);
  const files = allFiles.filter((file) => kept.includes(file.id));
  const [progress, setProgress] = useState<number | null>(null);
  const [queued, setQueued] = useState(QUEUE_IDS);
  const queue = allQueued.filter((item) => queued.includes(item.id));

  // A file being sent: its share grows until it is in.
  useEffect(() => {
    if (progress === null) return undefined;
    if (progress >= 1) {
      const timer = window.setTimeout(() => setProgress(null), 300);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setProgress(Math.min(progress + 0.14, 1)), 260);
    return () => window.clearTimeout(timer);
  }, [progress]);

  const sending: ReadonlyArray<AttachmentData> =
    progress === null ? [] : [{ id: "new", ...texts.files.upload, ...(progress < 1 ? { progress } : {}) }];
  const failed: AttachmentData = { id: "big", ...texts.files.big };
  return (
    <Section title={t.gallery.agentsDemo.sections.composer}>
      <Caption>{texts.modelChoice}</Caption>
      {/* @bodyshell-example model-selector */}
      <ModelSelector
        models={modelsOf(texts)}
        value={model}
        onValueChange={setModel}
        efforts={effortsOf(texts.efforts)}
        effort={effort}
        onEffortChange={setEffort}
        labels={modelLabels}
      />
      {/* @bodyshell-example-end */}
      <Caption>{texts.tiles}</Caption>
      <Attachments
        items={[...files, ...sending]}
        onRemove={(id) => setKept((all) => all.filter((each) => each !== id))}
        labels={attachmentsLabels}
      />
      <Row>
        <Button variant="outline" size="sm" disabled={progress !== null} onClick={() => setProgress(0)}>
          <PaperclipIcon data-icon="inline-start" />
          {texts.attach}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setKept(FILE_IDS)}>
          {texts.bringFiles}
        </Button>
      </Row>
      <Caption>{texts.inline}</Caption>
      {/* @bodyshell-example attachments */}
      <Attachments items={allFiles.slice(0, 3)} variant="inline" labels={attachmentsLabels} />
      {/* @bodyshell-example-end */}
      <Caption>{texts.list}</Caption>
      <Attachments
        items={[allFiles[1], { id: "up", ...texts.files.upload, progress: 0.42 }, failed].filter(
          (file): file is AttachmentData => file !== undefined,
        )}
        variant="list"
        onRemove={() => undefined}
        labels={attachmentsLabels}
        className="max-w-md"
      />
      <Caption>{texts.queued}</Caption>
      {/* @bodyshell-example message-queue */}
      <MessageQueue
        items={queue}
        onSendNow={(id) => setQueued((all) => all.filter((each) => each !== id))}
        onEdit={(id) => setQueued((all) => all.filter((each) => each !== id))}
        onRemove={(id) => setQueued((all) => all.filter((each) => each !== id))}
        labels={queueLabels}
        className="max-w-md"
      />
      {/* @bodyshell-example-end */}
      {queue.length < allQueued.length && (
        <Row>
          <Button variant="ghost" size="sm" onClick={() => setQueued(QUEUE_IDS)}>
            {texts.bringQueue}
          </Button>
        </Row>
      )}
    </Section>
  );
}

function queueOf(texts: Texts["composer"]["queue"]): ReadonlyArray<QueuedMessage> {
  return [
    { id: "q1", text: texts.q1 },
    { id: "q2", text: texts.q2, attachments: 2 },
    { id: "q3", text: texts.q3 },
  ];
}

const QUEUE_IDS: ReadonlyArray<string> = ["q1", "q2", "q3"];

function Replies() {
  const { t } = useI18n();
  const { branches: branchLabels, checkpoint: checkpointLabels, reasoning: reasoningLabels } = t.ui;
  const texts = t.gallery.agentsDemo.replies;
  const thoughts = texts.thoughts;
  const versions = texts.versions;
  const [written, setWritten] = useState(Number.POSITIVE_INFINITY);
  const [version, setVersion] = useState(1);
  const [session, restart] = useState(0);
  const reply = texts.session;
  const streaming = written < thoughts.length;

  useEffect(() => {
    if (!streaming) return undefined;
    const timer = window.setTimeout(() => setWritten((before) => before + 6), 40);
    return () => window.clearTimeout(timer);
  }, [streaming, written]);

  return (
    <Section title={t.gallery.agentsDemo.sections.replies}>
      <Caption>{texts.reasoning}</Caption>
      {/* @bodyshell-example reasoning */}
      <Reasoning streaming={streaming} labels={reasoningLabels}>
        {thoughts.slice(0, written)}
      </Reasoning>
      {/* @bodyshell-example-end */}
      <Row>
        <Button variant="outline" size="sm" disabled={streaming} onClick={() => setWritten(0)}>
          <RotateCwIcon data-icon="inline-start" />
          {texts.replay}
        </Button>
      </Row>
      <Caption>{texts.branches}</Caption>
      <Message from="assistant">
        <MessageBody>
          <MessageContent variant="plain">{versions[version]}</MessageContent>
          <MessageFooter>
            {/* @bodyshell-example message-branches */}
            <MessageBranches index={version} count={versions.length} onIndexChange={setVersion} labels={branchLabels} />
            {/* @bodyshell-example-end */}
          </MessageFooter>
        </MessageBody>
      </Message>
      <Caption>{texts.point}</Caption>
      {/* @bodyshell-example checkpoint */}
      <Checkpoint label={texts.checkpoint} detail={texts.checkpointDetail} labels={checkpointLabels} />
      {/* @bodyshell-example-end */}
      <Caption>{reply.guide}</Caption>
      {/* @bodyshell-example reply-session */}
      <ReplySession
        key={session}
        checkpoint={{
          callId: "edit-theme",
          result: reply.result,
          original: [reply.a, reply.b, reply.c],
          alternative: [reply.d, reply.e, reply.f],
        }}
        messages={queueOf(t.gallery.agentsDemo.composer.queue)}
        labels={{ ...t.ui.replySession, checkpoint: checkpointLabels, branches: branchLabels, queue: t.ui.queue }}
      />
      {/* @bodyshell-example-end */}
      <Row>
        <Button size="sm" variant="ghost" onClick={() => restart((value) => value + 1)}>
          <RotateCwIcon data-icon="inline-start" />
          {reply.reset}
        </Button>
      </Row>
    </Section>
  );
}

/** What `npm test` writes, line by line; the failing test's name is in the language in use. */
const outputOf = (failing: string): ReadonlyArray<string> => [
  "\x1b[2m> lighthouse@0.1.0 test\x1b[0m",
  "\x1b[2m> vitest run\x1b[0m",
  "",
  " \x1b[32m✓\x1b[0m src/theme/palette.test.ts \x1b[2m(6 tests)\x1b[0m 18ms",
  " \x1b[32m✓\x1b[0m src/theme/color.test.ts \x1b[2m(9 tests)\x1b[0m 11ms",
  " \x1b[31m✗\x1b[0m src/store.test.ts \x1b[2m(4 tests | 1 failed)\x1b[0m 42ms",
  `   \x1b[31m→ ${failing}\x1b[0m`,
  "",
  " \x1b[1mTest Files\x1b[0m  \x1b[31m1 failed\x1b[0m | \x1b[32m2 passed\x1b[0m (3)",
  " \x1b[1m     Tests\x1b[0m  \x1b[31m1 failed\x1b[0m | \x1b[32m18 passed\x1b[0m (19)",
  " \x1b[1m  Duration\x1b[0m  \x1b[33m1.42s\x1b[0m",
];

/** How many lines the output has. */
const OUTPUT_LINES = 11;

const TREE: ReadonlyArray<FileTreeNode> = [
  {
    name: "src",
    children: [
      {
        name: "components",
        children: [
          { name: "usage-meter.tsx", added: 164, change: "added" },
          { name: "provider-icon.tsx", added: 58, change: "added" },
        ],
      },
      {
        name: "theme",
        children: [
          { name: "palette.ts", added: 12, removed: 4, change: "modified" },
          { name: "legacy.ts", removed: 86, change: "deleted" },
        ],
      },
      { name: "preferences.ts", added: 21, removed: 2, change: "modified" },
    ],
  },
  { name: "README.md", added: 9, removed: 1, change: "modified" },
];

const TRACE = `TypeError: Cannot read properties of undefined (reading 'accent')
    at derivePalette (src/theme/palette.ts:42:18)
    at applyTheme (src/theme/theme.ts:17:21)
    at Object.setTheme (src/store.ts:88:5)
    at commitHookEffectListMount (node_modules/react-dom/cjs/react-dom-client.development.js:11905:29)
    at node:internal/process/task_queues:105:5`;

function suitesOf(names: Texts["runs"]["tests"]): ReadonlyArray<TestSuite> {
  return [
    {
      name: "src/store.test.ts",
      tests: [
        { name: names.loads, status: "passed", duration: "6 ms" },
        {
          name: names.keeps,
          status: "failed",
          duration: "31 ms",
          error: "AssertionError: expected 'light' to be 'dark'\n  at src/store.test.ts:48:27",
        },
        { name: names.ignores, status: "passed", duration: "3 ms" },
        { name: names.migrates, status: "skipped" },
      ],
    },
    {
      name: "src/theme/palette.test.ts",
      tests: [
        { name: names.derives, status: "passed", duration: "9 ms" },
        { name: names.readable, status: "passed", duration: "5 ms" },
      ],
    },
    {
      name: "src/theme/color.test.ts",
      tests: [
        { name: names.reads, status: "passed", duration: "2 ms" },
        { name: names.rejects, status: "passed", duration: "2 ms" },
      ],
    },
  ];
}

function Runs() {
  const { t } = useI18n();
  const { fileTree: fileTreeLabels, stack: stackLabels, terminal: terminalLabels, tests: testLabels } = t.ui;
  const texts = t.gallery.agentsDemo;
  const output = outputOf(texts.runs.tests.keeps);
  const [lines, setLines] = useState<number>(OUTPUT_LINES);
  const [selected, setSelected] = useState("src/theme/palette.ts");
  const [opened, setOpened] = useState("");
  const status: TerminalStatus = lines < OUTPUT_LINES ? "running" : "error";

  useEffect(() => {
    if (lines >= OUTPUT_LINES) return undefined;
    const timer = window.setTimeout(() => setLines((before) => before + 1), 260);
    return () => window.clearTimeout(timer);
  }, [lines]);

  return (
    <Section title={texts.sections.runs}>
      <Caption>{texts.runs.output}</Caption>
      {/* @bodyshell-example terminal */}
      <Terminal
        command="npm test"
        output={output
          .slice(0, lines)
          .map((line) => `${line}\n`)
          .join("")}
        status={status}
        exitCode={1}
        labels={terminalLabels}
      />
      {/* @bodyshell-example-end */}
      <Row>
        <Button variant="outline" size="sm" disabled={status === "running"} onClick={() => setLines(0)}>
          <RotateCwIcon data-icon="inline-start" />
          {texts.runs.runAgain}
        </Button>
      </Row>
      <Caption>{texts.runs.touched}</Caption>
      {/* @bodyshell-example file-tree */}
      <FileTree nodes={TREE} selected={selected} onSelect={setSelected} labels={fileTreeLabels} className="max-w-md" />
      {/* @bodyshell-example-end */}
      <p className="text-xs text-muted-foreground">
        {texts.runs.chosen} <code className="font-mono">{selected}</code>
      </p>
      <Caption>{texts.runs.error}</Caption>
      {/* @bodyshell-example stack-trace */}
      <StackTrace
        trace={TRACE}
        onFrameClick={(frame) => setOpened(`${frame.file ?? ""}:${frame.line ?? ""}`)}
        labels={stackLabels}
      />
      {/* @bodyshell-example-end */}
      {opened !== "" && (
        <p className="text-xs text-muted-foreground">
          {texts.runs.opened} <code className="font-mono">{opened}</code>
        </p>
      )}
      <Caption>{texts.runs.results}</Caption>
      {/* @bodyshell-example test-results */}
      <TestResults suites={suitesOf(texts.runs.tests)} duration={texts.seconds(1.42)} labels={testLabels} />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

function databasesOf(texts: Texts["questions"]["databases"]): ReadonlyArray<QuestionOption> {
  return [
    { value: "sqlite", label: "SQLite", description: texts.sqlite },
    { value: "postgres", label: "PostgreSQL", description: texts.postgres },
    { value: "later", label: texts.later, description: texts.laterHint },
  ];
}

function scopesOf(texts: Texts["questions"]["scopes"]): ReadonlyArray<QuestionOption> {
  return [
    { value: "src", label: texts.src },
    { value: "tests", label: texts.tests },
    { value: "docs", label: texts.docs },
  ];
}

const labelsOf = (options: ReadonlyArray<QuestionOption>, values: ReadonlyArray<string>): Array<string> =>
  options.filter((option) => values.includes(option.value)).map((option) => option.label);

/** An answer as given: the values chosen and the text typed, or a skipped question. Its words follow the language. */
type Answer = { readonly values: ReadonlyArray<string>; readonly other?: string | undefined } | "skipped";

function Questions() {
  const { t } = useI18n();
  const questionLabels = t.ui.questions;
  const texts = t.gallery.agentsDemo.questions;
  const databases = databasesOf(texts.databases);
  const scopes = scopesOf(texts.scopes);
  const [chosenDatabase, setDatabase] = useState<Answer | undefined>(undefined);
  const [chosenScope, setScope] = useState<Answer | undefined>(undefined);
  const said = (options: ReadonlyArray<QuestionOption>, answer: Answer | undefined): string | undefined =>
    answer === undefined
      ? undefined
      : answer === "skipped"
        ? texts.skipped
        : [...labelsOf(options, answer.values), answer.other].filter(Boolean).join(", ");
  const database = said(databases, chosenDatabase);
  const scope = said(scopes, chosenScope);
  return (
    <Section title={t.gallery.agentsDemo.sections.questions}>
      <Caption>{texts.single}</Caption>
      {/* @bodyshell-example questionnaire */}
      <Questionnaire
        question={texts.database}
        description={texts.databaseHint}
        options={databases}
        allowOther
        onSubmit={(values, other) => setDatabase({ values, other })}
        onSkip={() => setDatabase("skipped")}
        labels={questionLabels}
        className="max-w-md"
        {...(database === undefined ? {} : { answer: database })}
      />
      {/* @bodyshell-example-end */}
      <Caption>{texts.several}</Caption>
      <Questionnaire
        question={texts.scope}
        options={scopes}
        multiple
        onSubmit={(values) => setScope({ values })}
        labels={questionLabels}
        className="max-w-md"
        {...(scope === undefined ? {} : { answer: scope })}
      />
      {(database !== undefined || scope !== undefined) && (
        <Row>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDatabase(undefined);
              setScope(undefined);
            }}
          >
            {texts.again}
          </Button>
        </Row>
      )}
    </Section>
  );
}

export function AgentsMore() {
  return (
    <>
      <Composer />
      <Replies />
      <Runs />
      <Questions />
    </>
  );
}
