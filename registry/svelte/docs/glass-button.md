# Glass button

A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held pointer a little and swings back. It flashes where it was pressed and keeps a soft light there while held. Two glass buttons pulled together melt into one body, and a little of their light crosses over. Any attribute of a <button> passes through (onclick, aria-label, disabled…).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-button.json`, or `npx create-bodyshell add glass-button` in a project made by create-bodyshell
- **Import:** `import GlassButton from '$lib/components/ui/bodyshell/GlassButton.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassButton class="glass-demo__wide" onclick={() => answer(0)}>
  <GlassSwap
    text={done[0] ? t('gallery.glassDemo.button.done') : t('gallery.glassDemo.button.rest')}
  />
</GlassButton>
<GlassButton
  class="glass-demo__round"
  aria-label={done[1]
    ? t('gallery.glassDemo.button.added')
    : t('gallery.glassDemo.button.add')}
  onclick={() => answer(1)}
>
  <GlassSwap swapKey={done[1] ? 'check' : 'plus'}>
    {#if done[1]}
      <Check aria-hidden="true" />
    {:else}
      <Plus aria-hidden="true" />
    {/if}
  </GlassSwap>
</GlassButton>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L338), where it builds and runs; the names it uses without defining them come from that page.

## GlassButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pull` | `boolean` | `true` | Whether the glass follows a held pointer a little and swings back when let go (on by default). |
| `cover` | `number` |  | How much of the stage's tint covers the glass, 0 to 1 (the stage's lens setting by default; 0.6 reads well over any backdrop). |
| `children` | `Snippet` |  | The label: a GlassSwap changes it letter by letter. |

It also takes the props of `HTMLButtonAttributes` (from `svelte/elements`).
