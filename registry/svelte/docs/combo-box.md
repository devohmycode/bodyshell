# Combo box

A labelled field that searches a list of choices: typing narrows the list, the arrow keys move in it, Enter picks, Escape closes it. A click on the field or its chevron opens the whole list.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/combo-box.json`, or `npx create-bodyshell add combo-box` in a project made by create-bodyshell
- **Import:** `import ComboBox from '$lib/components/ui/bodyshell/ComboBox.svelte'`

## Example

```svelte
<ComboBox
  bind:value={language}
  options={languages}
  label={t('gallery.fields.combo.language')}
  placeholder={t('gallery.fields.combo.placeholder')}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryFields.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryFields.svelte#L75), where it builds and runs; the names it uses without defining them come from that page.

## ComboBox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string \| undefined` | required | The value of the option chosen. |
| `options` | `ComboOption[]` | required |  |
| `label` | `string` | required |  |
| `placeholder` | `string` |  |  |
| `emptyText` | `string` |  | Shown when nothing matches what was typed. |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(value: string \| undefined) => void` |  |  |

## Types

The same file exports them.

### ComboOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `disabled?` | `boolean` |  |

## Texts

It reads the message keys `controls.combo.empty`, `controls.combo.placeholder`, `controls.combo.showChoices`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
