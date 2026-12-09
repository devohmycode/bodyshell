# Radio group

A list of radio buttons, each with its label and an optional line of description under it. Arrow keys move between the choices and pick them.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/radio-group.json`, or `npx create-bodyshell add radio-group` in a project made by create-bodyshell
- **Import:** `import RadioGroup from '$lib/components/ui/bodyshell/RadioGroup.svelte'`

## Example

```svelte
<RadioGroup
  bind:value={sync}
  options={syncOptions}
  label={t('gallery.controls.radios.label')}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L209), where it builds and runs; the names it uses without defining them come from that page.

## RadioGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string` | required |  |
| `options` | `RadioOption[]` | required |  |
| `label` | `string` | required |  |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` |  |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(value: string) => void` |  |  |

## Types

The same file exports them.

### RadioOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `description?` | `string` |  |
| `disabled?` | `boolean` |  |
