# Tool call

A tool call in one line: the tool's name, what it does, how it went and how long it took. The line folds open to the arguments and the result, with a copy button, and to the error with a retry. After the Tool Call Card of affectUI and the Tool Result of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/tool-call`, or `npx create-bodyshell add tool-call` in a project made by create-bodyshell
- **Import:** `import ToolCall from '@/components/ui/bodyshell/ToolCall.vue'`
- **Brings along:** `button`

## Example

```vue
<ToolCall
  name="search_web"
  summary="Search for “WCAG text contrast”"
  status="success"
  duration="1.5 s"
  :input="pretty({ query: 'WCAG text contrast' })"
  :output="PAGES"
>
  <template #icon>
    <Search :size="14" aria-hidden="true" />
  </template>
</ToolCall>
<ToolCall
  v-model:open="fetchOpen"
  name="fetch_page"
  summary="Reading example.org/contrast"
  :status="fetchStatus"
  :duration="fetchStatus === 'running' ? undefined : fetchStatus === 'error' ? '8 s' : '1.4 s'"
  :input="PAGE"
  :error="fetchStatus === 'error' ? 'The page did not answer after 8 seconds.' : undefined"
  retryable
  @retry="retryFetch"
>
  <template #icon>
    <Globe :size="14" aria-hidden="true" />
  </template>
</ToolCall>
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L146), where it builds and runs; the names it uses without defining them come from that page.

## ToolCall

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | required | The tool's name, as the model calls it. |
| `summary` | `string` |  | What this call does, in a few words. |
| `status` | `ToolCallStatus` | `'running'` |  |
| `duration` | `string` |  | How long it took, written out: "1.5 s". |
| `input` | `string` |  | The arguments, as text (JSON, most often). |
| `output` | `string` |  | The result, as text. |
| `error` | `string` |  | Why the call failed. |
| `retryable` | `boolean` |  | Shows a button to run the call again under the error. |
| `open` (`v-model:open`) | `boolean` | `false` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `retry` |  |  |
| `update:open` | `value: boolean` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `icon` |  | Replaces the wrench. |
| `default` |  | Anything else the call has to show. |

## Types

The same file exports them.

### ToolCallStatus

`'running' | 'success' | 'error' | 'cancelled'`

## Texts

It reads the vue-i18n keys `agents.tool.arguments`, `agents.tool.result`, `agents.tool.retry`, `agents.tool.states.…`, `common.copied`, `common.copy`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
