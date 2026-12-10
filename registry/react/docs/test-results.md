# Test results

A test run by the agent: how many tests passed, failed and were skipped, a bar in the same shares, then each suite with its tests. A suite with a failure opens by itself and shows the failing test's message. After the Test Results of shadcn/ui (MIT) and of AI Elements (Apache-2.0).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/test-results`, or `npx create-bodyshell add test-results` in a project made by create-bodyshell
- **Import:** `import { TestResults } from "@/components/ui/bodyshell/test-results"`
- **Brings along:** `collapsible`

## Example

```tsx
<TestResults suites={suitesOf(texts.runs.tests)} duration={texts.seconds(1.42)} labels={testLabels} />
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L376), where it builds and runs; the names it uses without defining them come from that page.

## TestResults

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `suites` | `ReadonlyArray<TestSuite>` | required |  |
| `duration` | `string` |  | How long the run took, written out: "2,4 s". |
| `labels` | `TestResultsLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### TestCase

| Field | Type | Description |
| --- | --- | --- |
| `name` | `string` |  |
| `status` | `TestStatus` |  |
| `duration?` | `string` | How long it took, written out: "12 ms". |
| `error?` | `string` | Why it failed: the assertion's message, the trace. |

### TestResultsLabels

| Field | Type | Description |
| --- | --- | --- |
| `bar` | `(summary: string) => string` | What the bar shows, around the counts: "Test results: 2 failed, 12 passed". |
| `count` | `Readonly<Record<TestStatus, (count: number) => string>>` | Each count in words: "12 passed". |
| `status` | `Readonly<Record<TestStatus, string>>` |  |
| `score` | `(passed: number, total: number) => string` | A suite's score: "3 sur 4". |

### TestStatus

`"passed" | "failed" | "skipped" | "running"`

### TestSuite

| Field | Type | Description |
| --- | --- | --- |
| `name` | `string` |  |
| `tests` | `ReadonlyArray<TestCase>` |  |

## Texts

Its `labels` property takes `bar`, `count`, `status`, `score`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
