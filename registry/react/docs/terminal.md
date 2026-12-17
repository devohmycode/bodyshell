# Terminal

A command the agent runs and what it prints: the output arrives line by line with its colours, the view follows it while the reader stays at the bottom, and the heading ends on the exit code. After the Terminal of AI Elements (Apache-2.0) and the Terminal block of assistant-ui (MIT).

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/terminal`, or `npx create-bodyshell add terminal` in a project made by create-bodyshell
- **Import:** `import { Terminal } from "@/components/ui/bodyshell/terminal"`
- **Brings along:** `button`

## Example

```tsx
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
```

From [`templates/react/src/pages/gallery/AgentsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsMore.tsx#L347), where it builds and runs; the names it uses without defining them come from that page.

## Terminal

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `command` | `string` |  | The command, shown after a prompt on the first line. |
| `output` | `string` | required | What the command printed so far, colour codes included. |
| `status` | `TerminalStatus` | `"running"` |  |
| `exitCode` | `number` |  |  |
| `title` | `string` |  |  |
| `maxHeight` | `number` | `280` | Height, in pixels, from which the output scrolls. |
| `onClear` | `() => void` |  | Empties the output; without it, no button. |
| `labels` | `TerminalLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### TerminalLabels

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` | The heading when no title is given: "Terminal". |
| `running` | `string` |  |
| `exit` | `(code: number) => string` | How the command ended: "Code de sortie 1". |
| `copy` | `string` |  |
| `copied` | `string` |  |
| `copyFailed?` | `string` |  |
| `clear` | `string` |  |

### TerminalStatus

`"running" | "success" | "error"`

## Texts

Its `labels` property takes `title`, `running`, `exit`, `copy`, `copied`, `copyFailed`, `clear`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
