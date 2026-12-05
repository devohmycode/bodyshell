# Breadcrumb

Where the page sits in the site: the path from the root as links separated by arrows, the last one being the page on screen. With `max`, the middle levels fold into a menu behind an ellipsis. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/breadcrumb`, or `npx create-bodyshell add breadcrumb` in a project made by create-bodyshell
- **Import:** `import AppBreadcrumb from '@/components/ui/bodyshell/AppBreadcrumb.vue'`
- **Brings along:** `dropdown-menu`

## Example

```vue
<AppBreadcrumb :items="crumbs" @select="notify(`Level chosen: ${crumbs[$event]?.label}`)" />
<AppBreadcrumb
  :items="crumbs"
  :max="3"
  label="Collapsed breadcrumb"
  @select="notify(`Level chosen: ${crumbs[$event]?.label}`)"
/>
```

From [`templates/vue/src/pages/gallery/GalleryNavigation.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryNavigation.vue#L84), where it builds and runs; the names it uses without defining them come from that page.

## AppBreadcrumb

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `Crumb[]` | required | From the root to the page on screen, which is the last one. |
| `label` | `string` |  |  |
| `max` | `number` |  | How many items stay in view; the ones in the middle fold into a menu. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `index: number` |  |

## Types

The same file exports them.

### Crumb

| Field | Type | Description |
| --- | --- | --- |
| `label` | `string` |  |
| `to?` | `RouteLocationRaw` | A route to go to; without one, a click emits `select`. |

## Texts

It reads the vue-i18n keys `controls.breadcrumb.label`, `controls.breadcrumb.showHidden`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
