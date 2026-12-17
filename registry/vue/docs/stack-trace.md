# Stack trace

A failure and where it happened: the kind of error and its message, then the calls that led to it, read from a raw trace and folded under a count. Calls inside libraries step back, and a button copies the trace. With `linkable`, each call's place asks to be opened. After the Stack Trace of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/stack-trace`, or `npx create-bodyshell add stack-trace` in a project made by create-bodyshell
- **Import:** `import StackTrace from '@/components/ui/bodyshell/StackTrace.vue'`

## Example

```vue
<StackTrace :trace="TRACE" linkable @frame="openFrame" />
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L425), where it builds and runs; the names it uses without defining them come from that page.

## StackTrace

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trace` | `string` | required | The trace as it was thrown: `error.stack`. |
| `linkable` | `boolean` |  | Makes each call's place a button that asks to open it. |
| `maxHeight` | `string` | `'240px'` | Any CSS length from which the calls scroll. |
| `open` (`v-model:open`) | `boolean` | `true` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `frame` | `frame: StackFrame` |  |
| `update:open` | `value: boolean` |  |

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

## Texts

It reads the vue-i18n keys `agents.stack.calls`, `common.copied`, `common.copy`, `common.copyFailed`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
