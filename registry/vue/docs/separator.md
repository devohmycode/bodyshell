# Separator

A thin line between two parts, horizontal or vertical; a horizontal one can carry a word in the middle. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/separator`, or `npx create-bodyshell add separator` in a project made by create-bodyshell
- **Import:** `import AppSeparator from '@/components/ui/bodyshell/AppSeparator.vue'`

## Example

```vue
<AppSeparator />
<AppSeparator :label="t('gallery.display.keys.or')" />
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L245), where it builds and runs; the names it uses without defining them come from that page.

## AppSeparator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` |  |
| `label` | `string` |  | A word in the middle of a horizontal separator. |
