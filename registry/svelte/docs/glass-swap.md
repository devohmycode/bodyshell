# Glass swap

A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. Nothing plays for what is there from the start; under reduced motion the new label fades in.

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-swap.json`, or `npx create-bodyshell add glass-swap` in a project made by create-bodyshell
- **Import:** `import GlassSwap from '$lib/components/ui/bodyshell/GlassSwap.svelte'`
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

## GlassSwap

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` |  | The label as text: it comes in letter by letter. Leave it out to give anything else as children. |
| `swapKey` | `string` |  | What tells one label from the next when it is not text (an icon's name). |
| `tempo` | `SwapTempo` |  | The tempo of the change: the GlassConfig's around, else default; quick plays it in 250 ms. |
| `whole` | `boolean` | `false` | Text rises in as one piece too, as an icon does. |
| `children` | `Snippet` |  | The label when it is not text: an icon, for instance, rises in as one piece. |

It also takes the props of `HTMLAttributes<HTMLSpanElement>` (from `svelte/elements`).
