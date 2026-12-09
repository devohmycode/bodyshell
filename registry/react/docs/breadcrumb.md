# Breadcrumb

Where the page sits in the site: the path from the root as links separated by arrows, the last one being the page on screen. With `max`, the middle levels fold into a menu behind an ellipsis. After the AppBreadcrumb of the Bodyshell Vue template.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/breadcrumb`, or `npx create-bodyshell add breadcrumb` in a project made by create-bodyshell
- **Import:** `import { Breadcrumb } from "@/components/ui/bodyshell/breadcrumb"`
- **Brings along:** `dropdown-menu`

## Example

```tsx
<Breadcrumb
  items={trail}
  max={4}
  onSelect={(index) => notify(texts.goTo(trail[index]?.label ?? ""))}
  labels={t.ui.breadcrumb}
/>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L238), where it builds and runs; the names it uses without defining them come from that page.

## Breadcrumb

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ReadonlyArray<Crumb>` | required | From the root to the page on screen, which is the last one. |
| `max` | `number` |  | How many levels stay in view; the ones in the middle fold into a menu. |
| `onSelect` | `(index: number) => void` |  | A level was chosen; it receives its place in `items`. |
| `labels` | `BreadcrumbLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### Crumb

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` |  |
| `href?` | `string` | A link to follow; without one, choosing the level calls `onSelect`. |

### BreadcrumbLabels

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` | Names the trail for a screen reader. |
| `showHidden` | `string` | Names the button that shows the folded levels. |

## Texts

Its `labels` property takes `label`, `showHidden`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
