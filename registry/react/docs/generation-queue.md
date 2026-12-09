# Generation queue

The generation jobs in progress and done, shown the same for every provider. Each has a tile at the shape of the result, its state, the time spent or the usual time, the cost, the log to unfold, and Cancel, Retry and Remove. It follows a job queue (lib/job-queue.ts), which keeps the jobs across a reload; the adapters it sends through are in lib/provider-adapters.ts.

- **Module:** `generate` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/generation-queue`, or `npx create-bodyshell add generation-queue` in a project made by create-bodyshell
- **Import:** `import { GenerationQueue } from "@/components/ui/bodyshell/generation-queue"`
- **Brings along:** `badge`, `button`, `collapsible`, `progress`

## Example

```tsx
<Row>
  <Button variant="outline" onClick={() => queue.submit(imageJob, "offline")}>
    {texts.jobs.image}
  </Button>
  <Button variant="outline" onClick={() => queue.submit(videoJob, "offline")}>
    {texts.jobs.video}
  </Button>
  <Button variant="outline" onClick={() => queue.submit(speechOf(texts.prompts), "offline")}>
    {texts.jobs.speech}
  </Button>
  <Button
    variant="outline"
    onClick={() => queue.submit({ ...videoJob, params: { ...videoJob.params, outcome: "failed" } }, "offline")}
  >
    {texts.jobs.fails}
  </Button>
  <Button
    variant="outline"
    onClick={() => queue.submit({ ...imageJob, params: { ...imageJob.params, outcome: "blocked" } }, "offline")}
  >
    {texts.jobs.blocked}
  </Button>
  <Button variant="outline" onClick={() => queue.create(imageJob, "offline")}>
    {texts.jobs.draft}
  </Button>
</Row>
<GenerationQueue queue={queue} labels={t.ui.generationQueue} />
```

From [`templates/react/src/pages/gallery/GenerateGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GenerateGallery.tsx#L359), where it builds and runs; the names it uses without defining them come from that page.

## GenerationQueue

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `queue` | `JobQueue` | required |  |
| `labels` | `GenerationQueueLabels` | required |  |
| `onOpen` | `(job: Job) => void` |  | Opens a result, from its tile. |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GenerationQueueLabels

| Field | Type | Description |
| --- | --- | --- |
| `list` | `string` | Names the list. |
| `empty` | `string` |  |
| `states` | `Readonly<Record<JobState, string>>` |  |
| `kinds` | `Readonly<Record<JobKind, string>>` |  |
| `queuePosition` | `(position: number) => string` |  |
| `elapsed` | `(time: string) => string` | The time spent, while the usual time is unknown. |
| `elapsedOf` | `(time: string, expected: string) => string` | The time spent, and the usual time. |
| `took` | `(time: string) => string` | The time an ended job took. |
| `cost` | `(amount: number, unit: string) => string` |  |
| `progress` | `string` | Names the progress bar. |
| `logs` | `(lines: number) => string` |  |
| `send` | `string` | Sends a draft. |
| `cancel` | `string` |  |
| `retry` | `string` |  |
| `remove` | `string` |  |
| `open` | `string` | Opens a result. |
| `blockedHint` | `string` | Says what a blocked job needs: a changed request. |
| `errors` | `Readonly<Partial<Record<string, string>>>` | Texts for the kinds of error the queue and the shipped adapters report, by code; others show the provider's message. |
| `ended` | `(kind: string, state: string) => string` | Says a job ended: its kind and its state. |

## Texts

Its `labels` property takes `list`, `empty`, `states`, `kinds`, `queuePosition`, `elapsed`, `elapsedOf`, `took`, `cost`, `progress`, `logs`, `send`, `cancel`, `retry`, `remove`, `open`, `blockedHint`, `errors`, `ended`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
