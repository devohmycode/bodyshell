# Reference slots

The references of a generation in named slots: the start and end frames, or a character, a style and a subject, as the mode proposes. A slot takes an image dropped from the desktop or dragged from a gallery, a file chosen, or one generated for it. It shows the image being sent, ready with its role, or refused with the reason: its type, its size, or a face where none is taken. The slots and their rules come from shared/references.ts.

- **Module:** `generate` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/reference-slots`, or `npx create-bodyshell add reference-slots` in a project made by create-bodyshell
- **Import:** `import ReferenceSlots from '@/components/ui/bodyshell/ReferenceSlots.vue'`
- **Brings along:** `button`, `dropdown-menu`, `segmented-control`, `spinner`

## Example

```vue
<ReferenceSlots
  v-model="references"
  v-model:mode="referenceMode"
  :roles="model?.references ?? []"
  :model="model?.label ?? ''"
  :rules="RULES"
  :detect-face="detectFace"
  :generate="generateReference"
/>
```

From [`templates/vue/src/pages/gallery/GalleryGenerate.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGenerate.vue#L238), where it builds and runs; the names it uses without defining them come from that page.

## ReferenceSlots

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modes` | `ReferenceMode[]` | `[...REFERENCE_MODES]` | The modes offered. |
| `roles` | `ReferenceRole[]` | `undefined` | The slots the model takes; the others are greyed. All of them when left out. |
| `model` | `string` | `''` | The model's name, for the reason a slot is greyed. |
| `rules` | `ReferenceRules` | `{}` |  |
| `upload` | `(file: File, role: ReferenceRole) => Promise<string>` | `undefined` | Sends a file where the app keeps it, and gives its address; without it, the page's own address of the file. |
| `detectFace` | `(image: ReferenceImage & { file?: File }) => Promise<boolean>` | `undefined` | Says whether an image shows a face, for the slots that take none: a file dropped or chosen, or an image dragged from a gallery. |
| `generate` | `(role: ReferenceRole) => Promise<ReferenceImage>` | `undefined` | Makes an image for a slot, such as with a generation; without it, no Generate button. |
| `modelValue` (`v-model`) | `ReferenceSet` | required |  |
| `mode` (`v-model:mode`) | `ReferenceMode` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: ReferenceSet` |  |
| `update:mode` | `value: ReferenceMode` |  |

## Types

The same file exports them.

### ReferenceImage

An image the app gives a slot: one generated for it, or one dragged from a gallery.

| Field | Type | Description |
| --- | --- | --- |
| `url` | `string` |  |
| `name` | `string` |  |
| `type?` | `string` |  |
| `size?` | `number` |  |

## Texts

It reads the vue-i18n keys `generation.references.choose`, `generation.references.empty`, `generation.references.generate`, `generation.references.mode`, `generation.references.modes.…`, `generation.references.references`, `generation.references.refusals.size`, `generation.references.refusals.type`, `generation.references.refusals.…`, `generation.references.release`, `generation.references.remove`, `generation.references.replace`, `generation.references.roles.…`, `generation.references.sending`, `generation.references.textHint`, `generation.references.untaken`, `generation.references.useAs`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
