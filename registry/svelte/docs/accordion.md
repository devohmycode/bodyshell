# Accordion

A list of titles that each open their content below them, one at a time or several with `multiple`; a second click closes. Arrow keys, Home and End move between titles; `panel(value)` draws an entry's content.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/accordion.json`, or `npx create-bodyshell add accordion` in a project made by create-bodyshell
- **Import:** `import AppAccordion from '$lib/components/ui/bodyshell/AppAccordion.svelte'`

## Example

```svelte
<AppAccordion bind:value={openEntry} items={questions}>
  {#snippet panel(value)}
    {#if value === 'install'}
      <code>npm install</code>, then <code>npm run dev</code>.
    {:else if value === 'theme'}
      By changing <code>--accent</code> in <code>src/styles/theme.css</code>, under
      <code>:root</code> and under <code>:root.dark</code>.
    {:else if value === 'desktop'}
      No: without the <code>src-tauri</code> folder, the template stays a web app.
    {/if}
  {/snippet}
</AppAccordion>
```

From [`templates/svelte/src/pages/gallery/GalleryNavigation.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryNavigation.svelte#L101), where it builds and runs; the names it uses without defining them come from that page.

## AppAccordion

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (`bind:value`) | `string \| string[]` |  | The entry open (`''` for none), or the entries open when `multiple` is set. |
| `items` | `AccordionEntry[]` | required |  |
| `multiple` | `boolean` | `false` | Lets several entries stay open at once. |
| `panel` | `Snippet<[string]>` | required |  |
| `onchange` | `(value: string \| string[]) => void` |  |  |

## Types

The same file exports them.

### AccordionEntry

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` | Also what the `panel` snippet is given, to draw that entry's content. |
| `title` | `string` |  |
| `disabled?` | `boolean` |  |
