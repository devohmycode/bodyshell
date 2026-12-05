# Tool call

A tool call in one line: the tool's name, what it does, how it went and how long it took. The line folds open to the arguments and the result, with a copy button, and to the error with a retry. A group sums up several calls. After the Tool Call Card of affectUI and the Tool Result of beUI (MIT), on this folder's collapsible.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/tool-call`, or `npx create-bodyshell add tool-call` in a project made by create-bodyshell
- **Import:** `import { ToolCall, ToolCallSection, ToolCallError, ToolCallGroup } from "@/components/ui/bodyshell/tool-call"`
- **Brings along:** `button`, `collapsible`

## Example

```tsx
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
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L443), where it builds and runs; the names it uses without defining them come from that page.

## ToolCall

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | required | The tool's name, as the model calls it. |
| `summary` | `React.ReactNode` |  | What this call does, in a few words. |
| `status` | `ToolCallStatus` | `"running"` |  |
| `duration` | `string` |  | How long it took, written out: "1,5 s". |
| `icon` | `React.ReactNode` |  | Replaces the wrench. |
| `open` | `boolean` |  |  |
| `defaultOpen` | `boolean` | `false` |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `labels` | `{ readonly status: Readonly<Record<ToolCallStatus, string>> }` | required | How each state is said; an error's is written beside its sign. |
| `className` | `string` |  |  |
| `children` | `React.ReactNode` |  | The folded part: sections, an error. |

## ToolCallSection

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `copyText` | `string` |  | What the copy button copies; without it, no button. |
| `labels` | `{ readonly copy: string; readonly copied: string }` | required |  |
| `maxHeight` | `number` | `220` | Height, in pixels, from which the part scrolls. |
| `className` | `string` |  |  |
| `children` | `React.ReactNode` | required |  |

## ToolCallError

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onRetry` | `() => void` |  |  |
| `labels` | `{ readonly retry: string }` | required |  |
| `className` | `string` |  |  |
| `children` | `React.ReactNode` | required |  |

## ToolCallGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `React.ReactNode` | required |  |
| `meta` | `React.ReactNode` |  | The quiet rest of the line: failures, total time. |
| `defaultOpen` | `boolean` | `true` |  |
| `className` | `string` |  |  |
| `children` | `React.ReactNode` | required |  |

## Types

The same file exports them.

### ToolCallStatus

`"running" | "success" | "error" | "cancelled"`

## Texts

Its `labels` property takes `status`, `copy`, `copied`, `retry`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
