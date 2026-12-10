# Breadcrumb

The path from the root to the page on screen, as links. With `max`, the levels in the middle fold into a menu that opens on a click or Enter; arrow keys move through it.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/breadcrumb.json`, or `npx create-bodyshell add breadcrumb` in a project made by create-bodyshell
- **Import:** `import AppBreadcrumb from '$lib/components/ui/bodyshell/AppBreadcrumb.svelte'`

## Example

```svelte
<AppBreadcrumb items={crumbs} onselect={chosen} />
<AppBreadcrumb
  items={crumbs}
  max={3}
  label={t('gallery.navigation.breadcrumb.collapsed')}
  onselect={chosen}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryNavigation.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryNavigation.svelte#L130), where it builds and runs; the names it uses without defining them come from that page.

## AppBreadcrumb

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `Crumb[]` | required | From the root to the page on screen, which is the last one. |
| `label` | `string` |  |  |
| `max` | `number` |  | How many items stay in view; the ones in the middle fold into a menu. |
| `onselect` | `(index: number) => void` |  | Hears the level chosen, by its index in `items`. |

## Types

The same file exports them.

### Crumb

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` |  |
| `href?` | `string` | The address of its page, as the app's router writes it (`href('home')`); without one, a click only calls `onselect`. |

## Texts

It reads the message keys `controls.breadcrumb.label`, `controls.breadcrumb.showHidden`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
