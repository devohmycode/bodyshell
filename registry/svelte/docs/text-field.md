# Text field

A labelled one-line text field, with an optional icon before the text, a hint and an error under it.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/text-field.json`, or `npx create-bodyshell add text-field` in a project made by create-bodyshell
- **Import:** `import TextField from '$lib/components/ui/bodyshell/TextField.svelte'`

## Example

```svelte
<TextField bind:value={name} label="Name" hint="Shown in the title bar." />
<TextField bind:value={query} label="Search" type="search" placeholder="Search…">
  {#snippet leading()}
    <Search size={15} />
  {/snippet}
</TextField>
<TextField
  bind:value={email}
  label="Email address"
  type="email"
  error={email.includes('.') ? undefined : 'Incomplete address.'}
/>
```

From [`templates/svelte/src/pages/gallery/GalleryFields.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryFields.svelte#L38), where it builds and runs; the names it uses without defining them come from that page.

## TextField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string` | required |  |
| `label` | `string` | required |  |
| `placeholder` | `string` |  |  |
| `hint` | `string` |  |  |
| `error` | `string` |  |  |
| `type` | `'text' \| 'search' \| 'email' \| 'password' \| 'url'` | `'text'` |  |
| `disabled` | `boolean` | `false` |  |
| `leading` | `Snippet` |  | Drawn in the box, before the text (an icon). |
