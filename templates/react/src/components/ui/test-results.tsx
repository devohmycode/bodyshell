// A test run by the agent: how many tests passed, failed and were
// skipped, a bar in the same shares, then each suite with its tests. A
// suite with a failure opens by itself and shows the failing test's
// message. After the Test Results of shadcn/ui (MIT) and of AI Elements
// (Apache-2.0).
import { cn } from "cn";
import { ChevronDownIcon, CircleCheckIcon, CircleDashedIcon, CircleXIcon, LoaderIcon } from "lucide-react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";

type TestStatus = "passed" | "failed" | "skipped" | "running";

interface TestCase {
  readonly name: string;
  readonly status: TestStatus;
  /** How long it took, written out: "12 ms". */
  readonly duration?: string;
  /** Why it failed: the assertion's message, the trace. */
  readonly error?: string;
}

interface TestSuite {
  readonly name: string;
  readonly tests: ReadonlyArray<TestCase>;
}

interface TestResultsLabels {
  /** What the bar shows, around the counts: "Test results: 2 failed, 12 passed". */
  readonly bar: (summary: string) => string;
  /** Each count in words: "12 passed". */
  readonly count: Readonly<Record<TestStatus, (count: number) => string>>;
  readonly status: Readonly<Record<TestStatus, string>>;
  /** A suite's score: "3 sur 4". */
  readonly score: (passed: number, total: number) => string;
}

const ORDER: ReadonlyArray<TestStatus> = ["failed", "running", "passed", "skipped"];

const TEXT: Readonly<Record<TestStatus, string>> = {
  passed: "text-[color-mix(in_oklch,var(--success),var(--foreground)_30%)]",
  failed: "text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]",
  skipped: "text-muted-foreground",
  running: "text-muted-foreground",
};

const FILL: Readonly<Record<TestStatus, string>> = {
  passed: "bg-success",
  failed: "bg-destructive",
  skipped: "bg-muted-foreground/40",
  running: "bg-primary/60",
};

function StatusSign({ status, label }: { readonly status: TestStatus; readonly label: string }) {
  const Icon =
    status === "passed"
      ? CircleCheckIcon
      : status === "failed"
        ? CircleXIcon
        : status === "running"
          ? LoaderIcon
          : CircleDashedIcon;
  return (
    <span className={cn("flex shrink-0 items-center", TEXT[status])}>
      <Icon aria-hidden className={cn("size-3.5", status === "running" && "animate-spin")} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

const countOf = (tests: ReadonlyArray<TestCase>, status: TestStatus): number =>
  tests.filter((test) => test.status === status).length;

// A suite is as bad as its worst test.
const suiteStatus = (suite: TestSuite): TestStatus =>
  ORDER.find((status) => countOf(suite.tests, status) > 0) ?? "skipped";

function TestResults({
  suites,
  duration,
  labels,
  className,
}: {
  readonly suites: ReadonlyArray<TestSuite>;
  /** How long the run took, written out: "2,4 s". */
  readonly duration?: string;
  readonly labels: TestResultsLabels;
  readonly className?: string;
}) {
  const tests = suites.flatMap((suite) => suite.tests);
  const counts = ORDER.map((status) => ({ status, count: countOf(tests, status) })).filter(
    (entry) => entry.count > 0,
  );
  const summary = counts.map((entry) => labels.count[entry.status](entry.count)).join(", ");
  return (
    <div
      data-slot="test-results"
      className={cn("grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border bg-card text-sm", className)}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2 px-3 py-2.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          {counts.map((entry) => (
            <span key={entry.status} data-status={entry.status} className={cn("font-medium", TEXT[entry.status])}>
              {labels.count[entry.status](entry.count)}
            </span>
          ))}
          {duration !== undefined && (
            <span className="ml-auto text-xs text-muted-foreground tabular-nums">{duration}</span>
          )}
        </div>
        <div
          role="img"
          aria-label={labels.bar(summary)}
          className="flex h-1.5 gap-0.5 overflow-hidden rounded-full"
        >
          {counts.map((entry) => (
            <span
              key={entry.status}
              style={{ flexGrow: entry.count }}
              className={cn("min-w-1 basis-0 rounded-full", FILL[entry.status])}
            />
          ))}
        </div>
      </div>
      {suites.map((suite) => {
        const status = suiteStatus(suite);
        return (
          <Collapsible
            key={suite.name}
            data-slot="test-suite"
            data-status={status}
            defaultOpen={status === "failed" || status === "running"}
            className="grid grid-cols-[minmax(0,1fr)] border-t"
          >
            <CollapsibleTrigger className="group/trigger flex w-full items-center gap-2 px-3 py-1.5 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
              <StatusSign status={status} label={labels.status[status]} />
              <span className="min-w-0 flex-1 truncate font-mono text-xs">{suite.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {labels.score(countOf(suite.tests, "passed"), suite.tests.length)}
              </span>
              <ChevronDownIcon
                aria-hidden
                className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
              />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-0.5 pr-3 pb-2 pl-8">
                {suite.tests.map((test) => (
                  <li
                    key={test.name}
                    data-slot="test-case"
                    data-status={test.status}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 py-0.5"
                  >
                    <StatusSign status={test.status} label={labels.status[test.status]} />
                    <span className={cn("wrap-anywhere", test.status === "skipped" && "text-muted-foreground")}>
                      {test.name}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">{test.duration}</span>
                    {test.error !== undefined && (
                      <pre
                        tabIndex={0}
                        className="col-span-2 col-start-2 mt-0.5 mb-1 max-h-40 overflow-auto rounded-lg bg-destructive/10 px-2.5 py-2 font-mono text-xs leading-5 text-[color-mix(in_oklch,var(--destructive),var(--foreground)_35%)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-destructive/15"
                      >
                        {test.error}
                      </pre>
                    )}
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        );
      })}
    </div>
  );
}

export { type TestCase, TestResults, type TestResultsLabels, type TestStatus, type TestSuite };
