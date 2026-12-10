# Tags input

A labelled field of words (tags). Enter, a comma, a paste or leaving the field adds the word typed; with the caret at the start, Backspace or Left picks the last tag, the arrows move between tags, Backspace or Delete removes the one picked.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/tags-input.json`, or `npx create-bodyshell add tags-input` in a project made by create-bodyshell
- **Import:** `import TagsInput from '$lib/components/ui/bodyshell/TagsInput.svelte'`

## Example

```svelte
<TagsInput
  bind:value={tags}
  label={t('gallery.fields.tags.label')}
  placeholder={t('gallery.fields.tags.placeholder')}
  hint={t('gallery.fields.tags.hint')}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryFields.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryFields.svelte#L96), where it builds and runs; the names it uses without defining them come from that page.

## TagsInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string[]` | required |  |
| `label` | `string` | required |  |
| `placeholder` | `string` |  |  |
| `hint` | `string` |  |  |
| `max` | `number` |  | The most tags that can be entered. |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(value: string[]) => void` |  |  |

## Texts

It reads the message keys `controls.tags.remove`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
