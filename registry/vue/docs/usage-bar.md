# Usage bar

How much of an allowance is spent: a bar whose spent part is solid and whose remainder is hatched, with a mark for the expected pace and a tag for the time left before the allowance comes back. After the Quota banner and Cost meter of assistant-ui (MIT), redrawn for a usage panel.

- **Module:** `usage` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/usage-bar`, or `npx create-bodyshell add usage-bar` in a project made by create-bodyshell
- **Import:** `import UsageBar from '@/components/ui/bodyshell/UsageBar.vue'`

## Example

```vue
<div class="gallery-grid">
  <UsageBar :value="18" color="hsl(var(--success))" :label="t('gallery.usage.storage')" />
  <UsageBar :value="74" color="hsl(var(--warning))" :label="t('gallery.usage.bandwidth')" />
  <UsageBar :value="96" color="hsl(var(--danger))" :label="t('gallery.usage.tokens')" />
</div>
```

From [`templates/vue/src/pages/gallery/GalleryUsage.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryUsage.vue#L151), where it builds and runs; the names it uses without defining them come from that page.

## UsageBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | required | What is spent, from 0 to `max`. |
| `max` | `number` | `100` |  |
| `color` | `string` |  | Any CSS colour; by default the group's, or the accent. |
| `marker` | `number` |  | Where the spending would stand at an even pace, from 0 to `max`. |
| `reset` | `string` |  | The time left before the allowance comes back, written out: "5d 7h". |
| `label` | `string` | required | What the bar measures. |
| `valueText` | `string` |  | The value as a sentence, when the bare figure does not say enough. |

## Texts

It reads the vue-i18n keys `usage.bar.pace`, `usage.bar.resets`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
