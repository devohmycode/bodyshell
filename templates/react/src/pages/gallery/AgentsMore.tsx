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
import { StackTrace } from "../../components/ui/stack-trace.tsx";
import { Terminal, type TerminalStatus } from "../../components/ui/terminal.tsx";
import { TestResults, type TestSuite } from "../../components/ui/test-results.tsx";
import { useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

const MODELS: ReadonlyArray<ModelOption> = [
  { id: "claude-opus", label: "Claude Opus", provider: "anthropic", description: "The most capable", tag: "200 k" },
  { id: "claude-sonnet", label: "Claude Sonnet", provider: "anthropic", description: "Balanced", tag: "200 k" },
  { id: "claude-haiku", label: "Claude Haiku", provider: "anthropic", description: "Fast and light", tag: "200 k" },
  { id: "gpt", label: "GPT", provider: "openai", description: "General purpose", tag: "400 k" },
  { id: "codex", label: "Codex", provider: "codex", description: "For code", tag: "400 k" },
  { id: "gemini-pro", label: "Gemini Pro", provider: "gemini", description: "Long documents", tag: "1 M" },
  { id: "gemini-flash", label: "Gemini Flash", provider: "gemini", description: "Quick answers", tag: "1 M" },
  { id: "mistral-large", label: "Mistral Large", provider: "mistral", description: "Multilingual", tag: "128 k" },
  { id: "grok", label: "Grok", provider: "grok", description: "Current events", tag: "256 k" },
  { id: "local", label: "Local model", provider: "ollama", description: "On this machine", tag: "32 k" },
];

const EFFORTS: ReadonlyArray<EffortOption> = [
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
];

// Pictures drawn here, so that the gallery loads nothing from the network.
const picture = (from: string, to: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><circle cx="68" cy="30" r="11" fill="#fff" fill-opacity=".85"/><path d="M0 96 34 52l20 22 14-12 28 34z" fill="#fff" fill-opacity=".55"/></svg>`,
  )}`;

const FILES: ReadonlyArray<AttachmentData> = [
  { id: "shot", name: "screenshot.png", type: "image/png", size: "412 KB", url: picture("#5b6ee1", "#d9508a") },
  { id: "spec", name: "requirements.pdf", type: "application/pdf", size: "1.2 MB" },
  { id: "data", name: "sales-2026.csv", type: "text/csv", size: "88 KB" },
  { id: "code", name: "palette.ts", size: "3 KB" },
];

function Composer() {
  const { attachments: attachmentsLabels, model: modelLabels, queue: queueLabels } = useI18n().t.ui;
  const [model, setModel] = useState("claude-sonnet");
  const [effort, setEffort] = useState("medium");
  const [files, setFiles] = useState(FILES);
  const [progress, setProgress] = useState<number | null>(null);
  const [queue, setQueue] = useState<ReadonlyArray<QueuedMessage>>(QUEUE);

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
    progress === null
      ? []
      : [{ id: "new", name: "mockup.fig", size: "4.2 MB", ...(progress < 1 ? { progress } : {}) }];
  const failed: AttachmentData = {
    id: "big",
    name: "archive.zip",
    size: "2.1 GB",
    error: "Too large: 25 MB at most",
  };
  return (
    <Section title="Around the prompt">
      <Caption>Model and effort choice</Caption>
      {/* @bodyshell-example model-selector */}
      <ModelSelector
        models={MODELS}
        value={model}
        onValueChange={setModel}
        efforts={EFFORTS}
        effort={effort}
        onEffortChange={setEffort}
        labels={modelLabels}
      />
      {/* @bodyshell-example-end */}
      <Caption>Attachments as tiles, with an upload in progress</Caption>
      <Attachments
        items={[...files, ...sending]}
        onRemove={(id) => setFiles((all) => all.filter((file) => file.id !== id))}
        labels={attachmentsLabels}
      />
      <Row>
        <Button variant="outline" size="sm" disabled={progress !== null} onClick={() => setProgress(0)}>
          <PaperclipIcon data-icon="inline-start" />
          Attach a file
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setFiles(FILES)}>
          Bring the files back
        </Button>
      </Row>
      <Caption>Inline, in a message</Caption>
      {/* @bodyshell-example attachments */}
      <Attachments items={FILES.slice(0, 3)} variant="inline" labels={attachmentsLabels} />
      {/* @bodyshell-example-end */}
      <Caption>As a list, with an upload and a failure</Caption>
      <Attachments
        items={[FILES[1], { id: "up", name: "mockup.fig", size: "4.2 MB", progress: 0.42 }, failed].filter(
          (file): file is AttachmentData => file !== undefined,
        )}
        variant="list"
        onRemove={() => undefined}
        labels={attachmentsLabels}
        className="max-w-md"
      />
      <Caption>Messages queued while an answer is written</Caption>
      {/* @bodyshell-example message-queue */}
      <MessageQueue
        items={queue}
        onSendNow={(id) => setQueue((all) => all.filter((item) => item.id !== id))}
        onEdit={(id) => setQueue((all) => all.filter((item) => item.id !== id))}
        onRemove={(id) => setQueue((all) => all.filter((item) => item.id !== id))}
        labels={queueLabels}
        className="max-w-md"
      />
      {/* @bodyshell-example-end */}
      {queue.length < QUEUE.length && (
        <Row>
          <Button variant="ghost" size="sm" onClick={() => setQueue(QUEUE)}>
            Bring the queue back
          </Button>
        </Row>
      )}
    </Section>
  );
}

const QUEUE: ReadonlyArray<QueuedMessage> = [
  { id: "q1", text: "Also add a high-contrast light theme." },
  { id: "q2", text: "And check that the sidebar stays readable with these screenshots.", attachments: 2 },
  { id: "q3", text: "Then update the README." },
];

const THOUGHTS =
  "The request is about the dark theme. The project already derives all its colours from two values, the background and the accent, so adding an entry to the catalogue is enough.\n\nWhat is left is to check the contrast of text on the accent, which depends on the chosen lightness.";

const VERSIONS = [
  "Add an entry to the theme catalogue with a dark background and your accent colour.",
  "Two colours are enough: the background and the accent. The rest of the palette is derived from them.",
  "Open Settings, Themes, then “New theme”: choose the background, the accent, and save.",
] as const;

function Replies() {
  const { branches: branchLabels, checkpoint: checkpointLabels, reasoning: reasoningLabels } = useI18n().t.ui;
  const [written, setWritten] = useState(THOUGHTS.length);
  const [version, setVersion] = useState(1);
  const [restoring, setRestoring] = useState(false);
  const streaming = written < THOUGHTS.length;

  useEffect(() => {
    if (!streaming) return undefined;
    const timer = window.setTimeout(() => setWritten((before) => before + 6), 40);
    return () => window.clearTimeout(timer);
  }, [streaming, written]);

  useEffect(() => {
    if (!restoring) return undefined;
    const timer = window.setTimeout(() => setRestoring(false), 1400);
    return () => window.clearTimeout(timer);
  }, [restoring]);

  return (
    <Section title="Reasoning, versions and checkpoints">
      <Caption>The reasoning opens while it is written, then folds</Caption>
      {/* @bodyshell-example reasoning */}
      <Reasoning streaming={streaming} labels={reasoningLabels}>
        {THOUGHTS.slice(0, written)}
      </Reasoning>
      {/* @bodyshell-example-end */}
      <Row>
        <Button variant="outline" size="sm" disabled={streaming} onClick={() => setWritten(0)}>
          <RotateCwIcon data-icon="inline-start" />
          Replay
        </Button>
      </Row>
      <Caption>An answer asked again keeps its versions</Caption>
      <Message from="assistant">
        <MessageBody>
          <MessageContent variant="plain">{VERSIONS[version]}</MessageContent>
          <MessageFooter>
            {/* @bodyshell-example message-branches */}
            <MessageBranches
              index={version}
              count={VERSIONS.length}
              onIndexChange={setVersion}
              labels={branchLabels}
            />
            {/* @bodyshell-example-end */}
          </MessageFooter>
        </MessageBody>
      </Message>
      <Caption>A point to come back to</Caption>
      {/* @bodyshell-example checkpoint */}
      <Checkpoint
        label="Checkpoint"
        detail="2:32 pm, 3 files"
        restoring={restoring}
        onRestore={() => setRestoring(true)}
        labels={checkpointLabels}
      />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

const OUTPUT = [
  "\x1b[2m> bodyshell@0.1.0 test\x1b[0m",
  "\x1b[2m> vitest run\x1b[0m",
  "",
  " \x1b[32m✓\x1b[0m src/theme/palette.test.ts \x1b[2m(6 tests)\x1b[0m 18ms",
  " \x1b[32m✓\x1b[0m src/theme/color.test.ts \x1b[2m(9 tests)\x1b[0m 11ms",
  " \x1b[31m✗\x1b[0m src/store.test.ts \x1b[2m(4 tests | 1 failed)\x1b[0m 42ms",
  "   \x1b[31m→ keeps the chosen theme after a reload\x1b[0m",
  "",
  " \x1b[1mTest Files\x1b[0m  \x1b[31m1 failed\x1b[0m | \x1b[32m2 passed\x1b[0m (3)",
  " \x1b[1m     Tests\x1b[0m  \x1b[31m1 failed\x1b[0m | \x1b[32m18 passed\x1b[0m (19)",
  " \x1b[1m  Duration\x1b[0m  \x1b[33m1.42s\x1b[0m",
] as const;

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

const SUITES: ReadonlyArray<TestSuite> = [
  {
    name: "src/store.test.ts",
    tests: [
      { name: "loads the saved preferences", status: "passed", duration: "6 ms" },
      {
        name: "keeps the chosen theme after a reload",
        status: "failed",
        duration: "31 ms",
        error: "AssertionError: expected 'light' to be 'dark'\n  at src/store.test.ts:48:27",
      },
      { name: "ignores an unknown theme", status: "passed", duration: "3 ms" },
      { name: "migrates the old format", status: "skipped" },
    ],
  },
  {
    name: "src/theme/palette.test.ts",
    tests: [
      { name: "derives the palette from the background and the accent", status: "passed", duration: "9 ms" },
      { name: "keeps text readable on the accent", status: "passed", duration: "5 ms" },
    ],
  },
  {
    name: "src/theme/color.test.ts",
    tests: [
      { name: "reads a hexadecimal colour", status: "passed", duration: "2 ms" },
      { name: "rejects a malformed colour", status: "passed", duration: "2 ms" },
    ],
  },
];

function Runs() {
  const { fileTree: fileTreeLabels, stack: stackLabels, terminal: terminalLabels, tests: testLabels } = useI18n().t.ui;
  const [lines, setLines] = useState<number>(OUTPUT.length);
  const [selected, setSelected] = useState("src/theme/palette.ts");
  const [opened, setOpened] = useState("");
  const status: TerminalStatus = lines < OUTPUT.length ? "running" : "error";

  useEffect(() => {
    if (lines >= OUTPUT.length) return undefined;
    const timer = window.setTimeout(() => setLines((before) => before + 1), 260);
    return () => window.clearTimeout(timer);
  }, [lines]);

  return (
    <Section title="Runs">
      <Caption>A command and its output, as it comes</Caption>
      {/* @bodyshell-example terminal */}
      <Terminal
        command="npm test"
        output={OUTPUT.slice(0, lines).map((line) => `${line}\n`).join("")}
        status={status}
        exitCode={1}
        labels={terminalLabels}
      />
      {/* @bodyshell-example-end */}
      <Row>
        <Button variant="outline" size="sm" disabled={status === "running"} onClick={() => setLines(0)}>
          <RotateCwIcon data-icon="inline-start" />
          Run again
        </Button>
      </Row>
      <Caption>The files touched</Caption>
      {/* @bodyshell-example file-tree */}
      <FileTree
        nodes={TREE}
        selected={selected}
        onSelect={setSelected}
        labels={fileTreeLabels}
        className="max-w-md"
      />
      {/* @bodyshell-example-end */}
      <p className="text-xs text-muted-foreground">
        Chosen file: <code className="font-mono">{selected}</code>
      </p>
      <Caption>An error and its call stack</Caption>
      {/* @bodyshell-example stack-trace */}
      <StackTrace
        trace={TRACE}
        onFrameClick={(frame) => setOpened(`${frame.file ?? ""}:${frame.line ?? ""}`)}
        labels={stackLabels}
      />
      {/* @bodyshell-example-end */}
      {opened !== "" && (
        <p className="text-xs text-muted-foreground">
          Opened location: <code className="font-mono">{opened}</code>
        </p>
      )}
      <Caption>The test results</Caption>
      {/* @bodyshell-example test-results */}
      <TestResults suites={SUITES} duration="1.42 s" labels={testLabels} />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

const DATABASES: ReadonlyArray<QuestionOption> = [
  { value: "sqlite", label: "SQLite", description: "One file, nothing to install." },
  { value: "postgres", label: "PostgreSQL", description: "A server, for several users." },
  { value: "later", label: "I don't know yet", description: "Keep the data in memory for now." },
];

const SCOPES: ReadonlyArray<QuestionOption> = [
  { value: "src", label: "The app's code" },
  { value: "tests", label: "The tests" },
  { value: "docs", label: "The documentation" },
];

const labelsOf = (options: ReadonlyArray<QuestionOption>, values: ReadonlyArray<string>): Array<string> =>
  options.filter((option) => values.includes(option.value)).map((option) => option.label);

function Questions() {
  const { questions: questionLabels } = useI18n().t.ui;
  const [database, setDatabase] = useState<string | undefined>(undefined);
  const [scope, setScope] = useState<string | undefined>(undefined);
  return (
    <Section title="Agent questions">
      <Caption>One choice, or another answer</Caption>
      {/* @bodyshell-example questionnaire */}
      <Questionnaire
        question="Which database for this project?"
        description="The choice decides how the data is stored."
        options={DATABASES}
        allowOther
        onSubmit={(values, other) => setDatabase([...labelsOf(DATABASES, values), other].filter(Boolean).join(", "))}
        onSkip={() => setDatabase("Question skipped")}
        labels={questionLabels}
        className="max-w-md"
        {...(database === undefined ? {} : { answer: database })}
      />
      {/* @bodyshell-example-end */}
      <Caption>Several choices</Caption>
      <Questionnaire
        question="What can I change?"
        options={SCOPES}
        multiple
        onSubmit={(values) => setScope(labelsOf(SCOPES, values).join(", "))}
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
            Ask the questions again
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
