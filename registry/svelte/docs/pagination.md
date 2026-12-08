# Pagination

Buttons to move through the pages of a long list: previous, the first and last pages, the pages around the current one, next. Arrow keys, Home and End move between the buttons.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/pagination.json`, or `npx create-bodyshell add pagination` in a project made by create-bodyshell
- **Import:** `import AppPagination from '$lib/components/ui/bodyshell/AppPagination.svelte'`

## Example

```svelte
<AppPagination bind:page total={240} pageSize={10} />
```

From [`templates/svelte/src/pages/gallery/GalleryNavigation.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryNavigation.svelte#L117), where it builds and runs; the names it uses without defining them come from that page.

## AppPagination

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `page` (`bind:page`) | `number` | required | The page on screen, counted from 1. |
| `total` | `number` | required | How many entries there are in all. |
| `pageSize` | `number` | `10` |  |
| `siblingCount` | `number` | `1` | How many pages show on each side of the current one. |
| `label` | `string` |  |  |
| `onchange` | `(page: number) => void` |  |  |

## Texts

It reads the message keys `controls.pagination.label`, `controls.pagination.next`, `controls.pagination.previous`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
