# Source list

The sources an answer leans on, folded under one line that gives their count: each is a numbered link with its title and the site's name. After the Citations of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/source-list`, or `npx create-bodyshell add source-list` in a project made by create-bodyshell
- **Import:** `import SourceList from '@/components/ui/bodyshell/SourceList.vue'`

## Example

```vue
<SourceList :sources="sources" />
```

From [`templates/vue/src/pages/gallery/GalleryAgentTools.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentTools.vue#L276), where it builds and runs; the names it uses without defining them come from that page.

## SourceList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sources` | `CitationSource[]` | required |  |
| `title` | `string` |  | The fold's title; by default the count of sources. |
| `open` (`v-model:open`) | `boolean` | `false` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `value: boolean` |  |

## Types

The same file exports them.

### CitationSource

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` |  |
| `url` | `string` |  |
| `site?` | `string` | The site's name, shown in place of the address. |
| `excerpt?` | `string` | The passage the reply leans on. |

## Texts

It reads the vue-i18n keys `agents.sources.count`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
