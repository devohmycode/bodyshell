# Pin input

A one-time code typed into a row of boxes, one character each; the caret moves on by itself, a pasted code fills every box, and `oncomplete` hears the code once every box is filled.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/pin-input.json`, or `npx create-bodyshell add pin-input` in a project made by create-bodyshell
- **Import:** `import PinInput from '$lib/components/ui/bodyshell/PinInput.svelte'`

## Example

```svelte
<PinInput bind:value={code} label="Verification code" oncomplete={value => notify(`Code entered: ${value}`, 'success')} />
```

From [`templates/svelte/src/pages/gallery/GalleryFields.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryFields.svelte#L91), where it builds and runs; the names it uses without defining them come from that page.

## PinInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string` | required | The characters typed so far, as one string. |
| `label` | `string` | required |  |
| `length` | `number` | `6` |  |
| `numeric` | `boolean` | `true` | Accepts digits only. |
| `mask` | `boolean` | `false` | Hides what is typed, like a password. |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(value: string) => void` |  |  |
| `oncomplete` | `(value: string) => void` |  | Every box is filled. |
