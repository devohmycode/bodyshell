# Scroll area

A region that scrolls under thin bars of the theme, shown on hover, while scrolling or always. It scrolls past a set height, and with a label the keyboard can reach it. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/scroll-area`, or `npx create-bodyshell add scroll-area` in a project made by create-bodyshell
- **Import:** `import ScrollArea from '@/components/ui/bodyshell/ScrollArea.vue'`

## Example

```vue
<ScrollArea class="display__scroll" max-height="150px" label="Version history">
  <ul class="display__changes">
    <li v-for="change in changes" :key="change">{{ change }}</li>
  </ul>
</ScrollArea>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L264), where it builds and runs; the names it uses without defining them come from that page.

## ScrollArea

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `maxHeight` | `string` |  | Any CSS length; past it, the content scrolls. |
| `label` | `string` |  | Names the area for a screen reader, and lets the keyboard reach it to scroll. |
| `type` | `'hover' \| 'scroll' \| 'always' \| 'auto'` | `'hover'` | When the scrollbars show: on hover, while scrolling, or always. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
