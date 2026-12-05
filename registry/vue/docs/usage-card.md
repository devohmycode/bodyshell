# Usage card

One allowance as a card: its name, the share spent, a trend arrow, and a usage bar under them, with a mark for the expected pace and the time left before it comes back. After the Quota banner and Cost meter of assistant-ui (MIT), redrawn for a usage panel.

- **Module:** `usage` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/usage-card`, or `npx create-bodyshell add usage-card` in a project made by create-bodyshell
- **Import:** `import UsageCard from '@/components/ui/bodyshell/UsageCard.vue'`
- **Brings along:** `usage-bar`

## Example

```vue
<UsageCard
  v-for="allowance in account.allowances"
  :key="allowance.label"
  :label="allowance.label"
  :value="allowance.value"
  :reset="allowance.reset"
  :marker="allowance.marker"
  :trend="allowance.trend"
/>
```

From [`templates/vue/src/pages/gallery/GalleryUsage.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryUsage.vue#L102), where it builds and runs; the names it uses without defining them come from that page.

## UsageCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | Which allowance: "Weekly", "Session"… |
| `value` | `number` | required |  |
| `max` | `number` | `100` |  |
| `caption` | `string` |  | The word after the figure. |
| `trend` | `UsageTrend` |  | Which way the spending goes. |
| `color` | `string` |  |  |
| `marker` | `number` |  |  |
| `reset` | `string` |  |  |

## Types

The same file exports them.

### UsageTrend

`'up' | 'down' | 'steady'`

## Texts

It reads the vue-i18n keys `usage.card.caption`, `usage.card.trends.…`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
