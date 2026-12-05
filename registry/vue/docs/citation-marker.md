# Citation marker

A small numbered mark in a text, tied to one source of the list: a hover opens a preview of its site, title and excerpt, and a press leads to its address. Without a source, it is a plain number. After the Citations of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/citation-marker`, or `npx create-bodyshell add citation-marker` in a project made by create-bodyshell
- **Import:** `import CitationMarker from '@/components/ui/bodyshell/CitationMarker.vue'`
- **Brings along:** `source-list`

## Example

```vue
<p class="demo-prose">
  Body text needs a contrast of at least 4.5 to 1<CitationMarker :index="1" :source="SOURCES[0]" />.
  Two colours are enough to derive a whole palette<CitationMarker :index="2" :source="SOURCES[1]" />,
  and animations fade out when the system asks for it<CitationMarker :index="3" :source="SOURCES[2]" />.
</p>
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L229), where it builds and runs; the names it uses without defining them come from that page.

## CitationMarker

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `index` | `number` | required | The source's rank in the list, counted from 1. |
| `source` | `CitationSource` |  | With a source, the mark opens a preview on hover and leads to its address. |
