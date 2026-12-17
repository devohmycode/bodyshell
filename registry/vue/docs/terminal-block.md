# Terminal block

A command the agent runs and what it prints: the output keeps its colours, the view follows it while the reader stays at the bottom, and the heading ends on the exit code. A spinner shows while it runs; a copy button, and a clear button (with `clearable`). After the Terminal block of assistant-ui (MIT) and the Terminal of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/terminal-block`, or `npx create-bodyshell add terminal-block` in a project made by create-bodyshell
- **Import:** `import TerminalBlock from '@/components/ui/bodyshell/TerminalBlock.vue'`

## Example

```vue
<TerminalBlock command="npm test" :output="output" :status="running ? 'running' : 'error'" :exit-code="1" />
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L406), where it builds and runs; the names it uses without defining them come from that page.

## TerminalBlock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `command` | `string` |  | The command, shown after a prompt on the first line. |
| `output` | `string` | required | What the command printed so far, colour codes included. |
| `status` | `TerminalStatus` | `'running'` |  |
| `exitCode` | `number` |  |  |
| `title` | `string` |  |  |
| `maxHeight` | `string` | `'280px'` | Any CSS length from which the output scrolls. |
| `clearable` | `boolean` |  | Shows a button that asks to empty the output. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `clear` |  |  |

## Types

The same file exports them.

### TerminalStatus

`'running' | 'success' | 'error'`

## Texts

It reads the vue-i18n keys `agents.terminal.clear`, `agents.terminal.exitCode`, `agents.terminal.running`, `agents.terminal.title`, `common.copied`, `common.copy`, `common.copyFailed`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
