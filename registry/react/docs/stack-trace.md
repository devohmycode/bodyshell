# Stack trace

A failure and where it happened: the kind of error and its message, then the calls that led to it, read from the raw trace. The calls made inside libraries are dimmed, so that the application's own stand out, and a place in a file can be opened. After the Stack Trace of shadcn/ui (MIT) and of AI Elements (Apache-2.0).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/stack-trace`, or `npx create-bodyshell add stack-trace` in a project made by create-bodyshell
- **Import:** `import { StackTrace } from "@/components/ui/bodyshell/stack-trace"`
- **Brings along:** `button`, `collapsible`

## Example

```tsx
<StackTrace
  trace={TRACE}
  onFrameClick={(frame) => setOpened(`${frame.file ?? ""}:${frame.line ?? ""}`)}
  labels={stackLabels}
/>
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L373), where it builds and runs; the names it uses without defining them come from that page.

## StackTrace

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trace` | `string` | required | The trace as it was thrown: `error.stack`. |
| `defaultOpen` | `boolean` | `true` |  |
| `onFrameClick` | `(frame: StackFrame) => void` |  | Opens a call's place in its file; without it, the places are plain text. |
| `maxHeight` | `number` | `240` | Height, in pixels, from which the calls scroll. |
| `labels` | `StackTraceLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### StackFrame

| Field | Type | Description |
| --- | --- | --- |
| `fn?` | `string` | The function, when the trace names it. |
| `file?` | `string` |  |
| `line?` | `number` |  |
| `column?` | `number` |  |
| `internal` | `boolean` | A call made inside a library or the runtime. |
| `raw` | `string` |  |

### StackTraceLabels

| Field | Type | Description |
| --- | --- | --- |
| `frames` | `(count: number) => string` | The fold's title: "6 appels". |
| `copy` | `string` |  |
| `copied` | `string` |  |
| `copyFailed?` | `string` |  |

## Texts

Its `labels` property takes `frames`, `copy`, `copied`, `copyFailed`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
