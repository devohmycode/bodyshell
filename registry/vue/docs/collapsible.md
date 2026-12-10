# Collapsible

A block that folds: a trigger line with a title and a turning arrow, and a panel that opens and shuts. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/collapsible`, or `npx create-bodyshell add collapsible` in a project made by create-bodyshell
- **Import:** `import AppCollapsible from '@/components/ui/bodyshell/AppCollapsible.vue'`

## Example

```vue
<AppCollapsible v-model:open="detailsOpen" :title="t('gallery.navigation.accordion.collapsible')">
  {{ t('gallery.navigation.accordion.details') }}
</AppCollapsible>
```

From [`templates/vue/src/pages/gallery/GalleryNavigation.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryNavigation.vue#L147), where it builds and runs; the names it uses without defining them come from that page.

## AppCollapsible

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `disabled` | `boolean` |  |  |
| `open` (`v-model:open`) | `boolean` | `false` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `value: boolean` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
