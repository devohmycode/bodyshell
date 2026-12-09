# Rich text editor

A rich text editor on Tiptap (MIT), which takes and gives Markdown. Its toolbar and the usual shortcuts set bold, italic, headings, lists, quotes, code and links; typing Markdown ("# ", "- ", "**bold**") does the same. Pasted text keeps its structure and loses its styles. A chip, such as a tag or a mention, is one thing in the line: one Backspace removes it.

- **Module:** `editor` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/rich-text-editor`, or `npx create-bodyshell add rich-text-editor` in a project made by create-bodyshell
- **Import:** `import { RichTextEditor } from "@/components/ui/bodyshell/rich-text-editor"`
- **Brings along:** `button`, `input`, `popover`

## Example

```tsx
{/* The value is Markdown; a chip is put in from outside, through the editor's handle. */}
<RichTextEditor
  ref={editor}
  value={text}
  onValueChange={setText}
  placeholder={texts.placeholder}
  labels={t.ui.richText}
/>
<Row>
  <Button
    variant="outline"
    onClick={() => editor.current?.insertChip({ kind: "tag", id: "urgent", label: texts.urgent })}
  >
    {texts.insertTag}
  </Button>
  <Button
    variant="outline"
    onClick={() => editor.current?.insertChip({ kind: "mention", id: "ada", label: "@Ada Martin" })}
  >
    {texts.insertMention}
  </Button>
</Row>
```

From [`templates/react/src/pages/gallery/EditorGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/EditorGallery.tsx#L19), where it builds and runs; the names it uses without defining them come from that page.

## RichTextEditor

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` | required | The text, in Markdown. |
| `onValueChange` | `(markdown: string) => void` | required |  |
| `placeholder` | `string` |  |  |
| `disabled` | `boolean` | `false` |  |
| `labels` | `RichTextEditorLabels` | required |  |
| `className` | `string` |  |  |
| `ref` | `Ref<RichTextEditorHandle>` |  |  |

## Types

The same file exports them.

### RichTextEditorLabels

| Field | Type | Description |
| --- | --- | --- |
| `toolbar` | `string` | Names the toolbar: "Formatting". |
| `content` | `string` | Names the text itself. |
| `link` | `string` |  |
| `linkUrl` | `string` | Names the field of the link's address. |
| `linkApply` | `string` |  |
| `linkRemove` | `string` |  |

### RichTextEditorHandle

What a page does to the editor from outside.

| Field | Type | Description |
| --- | --- | --- |
| `insertChip` | `(chip: ChipData) => void` | Puts a chip where the cursor is. |
| `focus` | `() => void` |  |

## Texts

Its `labels` property takes `toolbar`, `content`, `link`, `linkUrl`, `linkApply`, `linkRemove`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
