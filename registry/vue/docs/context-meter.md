# Context meter

How full the model's context is: a small ring and a percentage, which open onto what fills it, part by part, and a button to compact it (with `compactable`). The ring warns as the limit nears. After the Context Meter of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/context-meter`, or `npx create-bodyshell add context-meter` in a project made by create-bodyshell
- **Import:** `import ContextMeter from '@/components/ui/bodyshell/ContextMeter.vue'`
- **Brings along:** `button`, `popover`

## Example

```vue
<ContextMeter :segments="segments" :limit="200_000" compactable :compacting="compacting" @compact="compact" />
<ContextMeter :segments="segments" :limit="100_000" />
<ContextMeter :segments="segments" :limit="90_000" />
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L286), where it builds and runs; the names it uses without defining them come from that page.

## ContextMeter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `segments` | `ContextSegment[]` | required | What fills the window: the prompt, the tools, the files, the conversation. |
| `limit` | `number` | required | The window's size, in tokens. |
| `warnAt` | `number` | `0.8` | Shares of the window from which the meter warns, then alarms. |
| `dangerAt` | `number` | `0.95` |  |
| `compactable` | `boolean` |  | Shows a button to compact the conversation. |
| `compacting` | `boolean` |  |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `compact` |  |  |

## Types

The same file exports them.

### ContextSegment

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` |  |
| `tokens` | `number` |  |

## Texts

It reads the vue-i18n keys `agents.context.compact`, `agents.context.compacting`, `agents.context.free`, `agents.context.label`, `agents.context.title`, `agents.context.usedOf`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
