# Reference slots

The references of a generation in named slots: the start and end frames, or a character, a style and a subject, as the mode proposes. A slot takes an image dropped from the desktop or dragged from a gallery, a file chosen, or one generated for it. It shows the image being sent, ready with its role, or refused with the reason: its type, its size, or a face where none is taken. The slots and their rules come from lib/references.ts.

- **Module:** `generate` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/reference-slots`, or `npx create-bodyshell add reference-slots` in a project made by create-bodyshell
- **Import:** `import { ReferenceSlots } from "@/components/ui/bodyshell/reference-slots"`
- **Brings along:** `button`, `dropdown-menu`, `segmented-control`, `spinner`

## Example

```tsx
<ReferenceSlots
  value={references}
  onValueChange={setReferences}
  mode={referenceMode}
  onModeChange={setReferenceMode}
  roles={model?.references ?? []}
  model={model?.label ?? ""}
  rules={{ accept: ["image/*"], maxSize: 5 * 1024 * 1024, noFaces: ["start", "end"] }}
  detectFace={async (image) => {
    await wait(500);
    return /portrait|face|selfie/i.test(image.name);
  }}
  onGenerate={generateReference}
  labels={t.ui.referenceSlots}
/>
```

From [`templates/react/src/pages/gallery/GenerateGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GenerateGallery.tsx#L274), where it builds and runs; the names it uses without defining them come from that page.

## ReferenceSlots

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `ReferenceSet` | required |  |
| `onValueChange` | `(value: ReferenceSet) => void` | required |  |
| `mode` | `ReferenceMode` | required |  |
| `onModeChange` | `(mode: ReferenceMode) => void` | required |  |
| `modes` | `ReadonlyArray<ReferenceMode>` | `REFERENCE_MODES` | The modes offered. |
| `roles` | `ReadonlyArray<ReferenceRole>` |  | The slots the model takes; the others are greyed. All of them when left out. |
| `model` | `string` |  | The model's name, for the reason a slot is greyed. |
| `rules` | `ReferenceRules` | `{}` |  |
| `upload` | `(file: File, role: ReferenceRole) => Promise<string>` |  | Sends a file where the app keeps it, and gives its address; without it, the page's own address of the file. |
| `detectFace` | `(image: ReferenceImage & { readonly file?: File }) => Promise<boolean>` |  | Says whether an image shows a face, for the slots that take none: a file dropped or chosen, or an image dragged from a gallery. |
| `onGenerate` | `(role: ReferenceRole) => Promise<ReferenceImage>` |  | Makes an image for a slot, such as with a generation; without it, no Generate button. |
| `labels` | `ReferenceSlotsLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### ReferenceSlotsLabels

| Field | Type | Description |
| --- | --- | --- |
| `references` | `string` | Names the slots. |
| `mode` | `string` | Names the choice of mode. |
| `modes` | `Readonly<Record<ReferenceMode, string>>` |  |
| `textHint` | `string` | Said in Text mode, where no slot is proposed. |
| `roles` | `Readonly<Record<ReferenceRole, string>>` |  |
| `empty` | `string` | In an empty slot. |
| `release` | `string` | While an image is over a slot. |
| `choose` | `(role: string) => string` | Opens the file picker of a slot. |
| `generate` | `string` | Asks the app for an image made for the slot. |
| `sending` | `string` |  |
| `replace` | `string` |  |
| `useAs` | `string` |  |
| `remove` | `(role: string) => string` |  |
| `refusals` | `{ readonly type: (accepted: string) => string; readonly size: (max: string) => string; re…` | Why a reference is refused; the type and size refusals say what is taken. |
| `untaken` | `(role: string, model: string) => string` | Says that the model does not take a slot. |

### ReferenceImage

An image the app gives a slot: one generated for it.

| Field | Type | Description |
| --- | --- | --- |
| `url` | `string` |  |
| `name` | `string` |  |
| `type?` | `string` |  |
| `size?` | `number` |  |

## Texts

Its `labels` property takes `references`, `mode`, `modes`, `textHint`, `roles`, `empty`, `release`, `choose`, `generate`, `sending`, `replace`, `useAs`, `remove`, `refusals`, `untaken`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
