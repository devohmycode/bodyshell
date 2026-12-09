# Pagination

Page buttons for a long list: previous and next, the first and last page, the numbers around the current one, and an ellipsis for each gap. After the AppPagination of the Bodyshell Vue template.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/pagination`, or `npx create-bodyshell add pagination` in a project made by create-bodyshell
- **Import:** `import { Pagination } from "@/components/ui/bodyshell/pagination"`

## Example

```tsx
<Pagination total={230} page={page} onPageChange={setPage} labels={t.ui.pagination} />
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L238), where it builds and runs; the names it uses without defining them come from that page.

## Pagination

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `total` | `number` | required | How many entries there are in all. |
| `pageSize` | `number` | `10` |  |
| `page` | `number` | required | The page on screen, counted from 1. |
| `onPageChange` | `(page: number) => void` | required |  |
| `siblingCount` | `number` | `1` | How many pages show on each side of the current one. |
| `labels` | `PaginationLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### PaginationLabels

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` | Names the pagination for a screen reader. |
| `previous` | `string` |  |
| `next` | `string` |  |
| `page` | `(page: number) => string` | Names the button of a page. |

## Texts

Its `labels` property takes `label`, `previous`, `next`, `page`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
