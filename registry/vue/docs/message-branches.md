# Message branches

A reply that was asked again has several versions: two arrows step through them, around the place of the one in view ("2 / 3"). Nothing is drawn while there is a single version. After the Message branches of assistant-ui (MIT) and of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/message-branches`, or `npx create-bodyshell add message-branches` in a project made by create-bodyshell
- **Import:** `import MessageBranches from '@/components/ui/bodyshell/MessageBranches.vue'`

## Example

```vue
<ChatMessage from="assistant">
  {{ t(`gallery.agents.reasoning.versions.${VERSIONS[version] ?? 'entry'}`) }}
  <template #footer>
    <MessageBranches v-model="version" :count="VERSIONS.length" />
  </template>
</ChatMessage>
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L368), where it builds and runs; the names it uses without defining them come from that page.

## MessageBranches

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `count` | `number` | required | How many versions the reply has; with a single one, nothing is drawn. |
| `modelValue` (`v-model`) | `number` | required | The version in view, counted from 0. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` |  |

## Texts

It reads the vue-i18n keys `agents.branches.next`, `agents.branches.position`, `agents.branches.previous`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
