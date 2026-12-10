# Toggle button

A button that stays pressed or not, like Bold in a text toolbar. `label` names it when it holds an icon alone; Space or Enter presses it.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/toggle-button.json`, or `npx create-bodyshell add toggle-button` in a project made by create-bodyshell
- **Import:** `import ToggleButton from '$lib/components/ui/bodyshell/ToggleButton.svelte'`

## Example

```svelte
<ToggleButton bind:checked={bold} size="icon" label={t('gallery.controls.toggles.bold')}>
  <Bold size={16} />
</ToggleButton>
<ToggleButton bind:checked={italic} size="icon" label={t('gallery.controls.toggles.italic')}>
  <Italic size={16} />
</ToggleButton>
<ToggleButton
  bind:checked={underline}
  size="icon"
  label={t('gallery.controls.toggles.underline')}
>
  <Underline size={16} />
</ToggleButton>
<ToggleButton bind:checked={pinned}>
  <Pin size={15} />
  {t('gallery.controls.toggles.pin')}
</ToggleButton>
```

From [`templates/svelte/src/pages/gallery/GalleryControls.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryControls.svelte#L123), where it builds and runs; the names it uses without defining them come from that page.

## ToggleButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` (`bind:checked`) | `boolean` | required | Whether the button is pressed. |
| `label` | `string` |  | Names the button when it holds an icon alone. |
| `size` | `'sm' \| 'md' \| 'icon'` | `'md'` |  |
| `disabled` | `boolean` | `false` |  |
| `children` | `Snippet` |  |  |
| `onchange` | `(checked: boolean) => void` |  |  |
