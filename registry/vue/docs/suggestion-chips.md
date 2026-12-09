# Suggestion chips

What to ask next, as a row of chips: a press on one hands its text back to be sent. After the AI components of affectUI and beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/suggestion-chips`, or `npx create-bodyshell add suggestion-chips` in a project made by create-bodyshell
- **Import:** `import SuggestionChips from '@/components/ui/bodyshell/SuggestionChips.vue'`

## Example

```vue
<SuggestionChips v-if="!busy" :items="followUps" :label="t('gallery.agents.suggested')" @select="ask" />
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L242), where it builds and runs; the names it uses without defining them come from that page.

## SuggestionChips

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `string[]` | required | The prompts offered, as they will be sent. |
| `label` | `string` |  |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `text: string` |  |

## Texts

It reads the vue-i18n keys `agents.suggestions.label`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
