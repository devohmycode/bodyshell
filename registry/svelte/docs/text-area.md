# Text area

A labelled text field over several lines, stretched by its corner, with a hint or an error under it and, given `maxlength`, a count of the characters typed.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/text-area.json`, or `npx create-bodyshell add text-area` in a project made by create-bodyshell
- **Import:** `import TextArea from '$lib/components/ui/bodyshell/TextArea.svelte'`

## Example

```svelte
<TextArea bind:value={notes} label={t('gallery.fields.text.notes')} rows={3} maxlength={160} />
```

From [`templates/svelte/src/pages/gallery/GalleryFields.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryFields.svelte#L64), where it builds and runs; the names it uses without defining them come from that page.

## TextArea

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string` | required |  |
| `label` | `string` | required |  |
| `placeholder` | `string` |  |  |
| `hint` | `string` |  |  |
| `error` | `string` |  |  |
| `rows` | `number` | `4` |  |
| `maxlength` | `number` |  | Shows a count of the characters typed, out of this many. |
| `disabled` | `boolean` | `false` |  |
