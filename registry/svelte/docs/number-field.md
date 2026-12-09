# Number field

A labelled number field with − and + buttons, written in the format of the language (or `formatOptions`, e.g. a percentage). Up and Down step the value, Page Up and Page Down by ten steps, Home and End go to the bounds, Enter or leaving the field takes what was typed; the wheel steps it while it has the focus.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/number-field.json`, or `npx create-bodyshell add number-field` in a project made by create-bodyshell
- **Import:** `import NumberField from '$lib/components/ui/bodyshell/NumberField.svelte'`

## Example

```svelte
<NumberField bind:value={copies} label={t('gallery.fields.numbers.copies')} min={1} max={99} />
<NumberField
  bind:value={zoom}
  label={t('gallery.fields.numbers.zoom')}
  min={0.25}
  max={4}
  step={0.25}
  formatOptions={{ style: 'percent' }}
  hint={t('gallery.fields.numbers.zoomHint')}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryFields.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryFields.svelte#L70), where it builds and runs; the names it uses without defining them come from that page.

## NumberField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `number` | required |  |
| `label` | `string` | required |  |
| `min` | `number` |  |  |
| `max` | `number` |  |  |
| `step` | `number` | `1` |  |
| `formatOptions` | `Intl.NumberFormatOptions` |  | How the number is written, for instance `{ style: 'percent' }`. |
| `locale` | `string` |  | The language whose number format is used. |
| `hint` | `string` |  |  |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(value: number) => void` |  |  |

## Texts

It reads the message keys `controls.number.decrease`, `controls.number.increase`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
