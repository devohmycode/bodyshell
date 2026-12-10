# Citation marker

A small numbered mark in a text, tied to one source of the list: a hover opens a preview of its site, title and excerpt, and a press leads to its address. Without a source, it is a plain number. After the Citations of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/citation-marker`, or `npx create-bodyshell add citation-marker` in a project made by create-bodyshell
- **Import:** `import CitationMarker from '@/components/ui/bodyshell/CitationMarker.vue'`
- **Brings along:** `source-list`

## Example

```vue
<i18n-t scope="global" keypath="gallery.agents.sources.prose" tag="p" class="demo-prose">
  <template #first>
    <CitationMarker :index="1" :source="sources[0]" />
  </template>
  <template #second>
    <CitationMarker :index="2" :source="sources[1]" />
  </template>
  <template #third>
    <CitationMarker :index="3" :source="sources[2]" />
  </template>
</i18n-t>
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L263), where it builds and runs; the names it uses without defining them come from that page.

## CitationMarker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `index` | `number` | required | The source's rank in the list, counted from 1. |
| `source` | `CitationSource` |  | With a source, the mark opens a preview on hover and leads to its address. |
