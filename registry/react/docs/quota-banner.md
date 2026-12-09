# Quota banner

What is left of an allowance, when it comes back and the way to get more. The count and the bar turn amber near the limit and red once nothing is left. The numbers are the application's: the banner counts nothing down by itself. After the Quota banner of assistant-ui (MIT).

- **Module:** `usage` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/quota-banner`, or `npx create-bodyshell add quota-banner` in a project made by create-bodyshell
- **Import:** `import { QuotaBanner } from "@/components/ui/bodyshell/quota-banner"`
- **Brings along:** `button`

## Example

```tsx
<QuotaBanner
  used={used}
  limit={limit}
  resetsIn={texts.hours(3, 12)}
  action={texts.upgrade}
  labels={quotaLabels}
  className="max-w-md"
/>
```

From [`templates/react/src/pages/gallery/UsageGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/UsageGallery.tsx#L198), where it builds and runs; the names it uses without defining them come from that page.

## QuotaBanner

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `used` | `number` | required |  |
| `limit` | `number` | required |  |
| `resetsIn` | `string` |  | The time before the allowance comes back, written out: "3h 12m". |
| `warnAt` | `number` | `0.9` | Share of the limit from which the banner warns. |
| `action` | `string` |  | The button's text: "Upgrade to Pro". Without it, no button. |
| `onAction` | `() => void` |  |  |
| `labels` | `QuotaBannerLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### QuotaBannerLabels

| Field | Type | Description |
| --- | --- | --- |
| `left` | `(count: number) => string` | What is left, in a sentence: "18 messages restants". |
| `used` | `(used: number, limit: number) => string` | What is spent, in a sentence: "32 of 50 used". |
| `resets` | `(when: string) => string` | When it comes back: "Back in 3h 12m". |
| `meter` | `string` | What the bar measures. |

## Texts

Its `labels` property takes `left`, `used`, `resets`, `meter`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
