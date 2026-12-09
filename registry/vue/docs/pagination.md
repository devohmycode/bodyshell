# Pagination

Page buttons for a long list: previous and next, the first and last page, the numbers around the current one, and dots for the gaps. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/pagination`, or `npx create-bodyshell add pagination` in a project made by create-bodyshell
- **Import:** `import AppPagination from '@/components/ui/bodyshell/AppPagination.vue'`

## Example

```vue
<AppPagination v-model:page="page" :total="240" :page-size="10" />
```

From [`templates/vue/src/pages/gallery/GalleryNavigation.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryNavigation.vue#L102), where it builds and runs; the names it uses without defining them come from that page.

## AppPagination

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `total` | `number` | required | How many entries there are in all. |
| `pageSize` | `number` | `10` |  |
| `siblingCount` | `number` | `1` | How many pages show on each side of the current one. |
| `label` | `string` |  |  |
| `page` (`v-model:page`) | `number` | required | The page on screen, counted from 1. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:page` | `value: number` |  |

## Texts

It reads the vue-i18n keys `controls.pagination.label`, `controls.pagination.next`, `controls.pagination.previous`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
