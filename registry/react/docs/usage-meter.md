# Usage meter

How much of an allowance is spent: a wide bar whose spent part is solid and whose remainder is hatched, with a mark for the expected pace and a tag for the time left before the allowance comes back. A card sets the bar beside its figure, a group gathers the cards of one provider under its mark. After the Quota banner and the Cost meter of assistant-ui (MIT), drawn for a usage panel.

- **Module:** `usage` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/usage-meter`, or `npx create-bodyshell add usage-meter` in a project made by create-bodyshell
- **Import:** `import { UsageBar, UsageCard, UsageGroup } from "@/components/ui/bodyshell/usage-meter"`

## Example

```tsx
<div className="grid gap-2 sm:grid-cols-3">
  <UsageBar value={18} color="var(--success)" label={texts.storage} labels={usageLabels} />
  <UsageBar value={74} color="var(--warning)" label={texts.bandwidth} labels={usageLabels} />
  <UsageBar value={96} color="var(--destructive)" label={texts.tokens} labels={usageLabels} />
</div>
```

From [`templates/react/src/pages/gallery/UsageGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/UsageGallery.tsx#L145), where it builds and runs; the names it uses without defining them come from that page.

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
| `labels` | `UsageBarLabels` | required |  |
| `className` | `string` |  |  |

## UsageCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | Which allowance: "Hebdomadaire", "Session"… |
| `value` | `number` | required |  |
| `max` | `number` | `100` |  |
| `caption` | `string` |  | The word after the figure: "used". |
| `trend` | `UsageTrend` |  | Which way the spending goes. |
| `color` | `string` |  |  |
| `marker` | `number` |  |  |
| `reset` | `string` |  |  |
| `labels` | `UsageCardLabels` | required |  |
| `className` | `string` |  |  |

## UsageGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` | required |  |
| `icon` | `React.ReactNode` |  | The provider's mark: a `ProviderIcon`, any icon. |
| `color` | `string` |  | The colour of the dot and of every bar of the group. |
| `action` | `React.ReactNode` |  | A control at the end of the heading: a handle, a menu. |
| `className` | `string` |  |  |
| `children` | `React.ReactNode` | required |  |

## Types

The same file exports them.

### UsageBarLabels

| Field | Type | Description |
| --- | --- | --- |
| `reset` | `(when: string) => string` | The time left, in a sentence: "Resets in 5d 7h". |
| `pace` | `(percent: number) => string` | The pace mark, in a sentence: "Rythme attendu : 80 %". |

### UsageCardLabels

| Field | Type | Description |
| --- | --- | --- |
| `percent` | `(percent: number) => string` | The figure as it is written: "36 %". |
| `trend` | `Readonly<Record<UsageTrend, string>>` |  |
| `reset` | `(when: string) => string` | The time left, in a sentence: "Resets in 5d 7h". |
| `pace` | `(percent: number) => string` | The pace mark, in a sentence: "Rythme attendu : 80 %". |

### UsageTrend

`"up" | "down" | "steady"`

## Texts

Its `labels` property takes `reset`, `pace`, `percent`, `trend`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
