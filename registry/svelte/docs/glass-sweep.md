# Glass sweep

A glass button that turns its GlassStage behind a wave of colour. While its action runs the stage leans in towards the button (1.5 s at least); when it is done the stage is struck further in, `onturn` lets the page change what the stage shows, and a ring of colour opens from under the button with the new page behind it, bending and blurring the picture as it passes and leaving its colour on the edges. Through `bind:this` it turns the stage from a side too. Under reduced motion, or without WebGL2, the page simply changes. Values from the liquid-glass kit (glass-sweep.ts) and, for the wave, Distortion Waves by Jakub Antalik (MIT; see shared/glass/sweep.ts).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-sweep.json`, or `npx create-bodyshell add glass-sweep` in a project made by create-bodyshell
- **Import:** `import GlassSweep from '$lib/components/ui/bodyshell/GlassSweep.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--pay">
  <div class="glass-backdrop" aria-hidden="true"></div>
  <div class="glass-receipt">
    {#if payment === 'paid'}
      <p class="glass-receipt__figure glass-receipt__figure--paid">
        {t('gallery.glassDemo.sweep.paid')}
      </p>
    {:else}
      <p class="glass-receipt__figure">{t('gallery.glassDemo.sweep.price')}</p>
      <p class="glass-receipt__order">{t('gallery.glassDemo.sweep.order')}</p>
    {/if}
  </div>
  {#if payment === 'paid' && settled}
    <button type="button" class="glass-receipt__back" data-glass-skip="" onclick={backToOrder}>
      {t('gallery.glassDemo.sweep.back')}
    </button>
  {/if}
  <GlassSweep
    bind:this={sweeper}
    colors={SUCCESS}
    aria-disabled={payment === 'paid'}
    onaction={pay}
    onturn={() => (payment = 'paid')}
    onsettled={() => (settled = true)}
  >
    <GlassSwap
      text={payment === 'idle'
        ? t('gallery.glassDemo.sweep.pay')
        : payment === 'paying'
          ? t('gallery.glassDemo.sweep.paying')
          : t('gallery.glassDemo.sweep.paid')}
    />
  </GlassSweep>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L977), where it builds and runs; the names it uses without defining them come from that page.

## GlassSweep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onaction` | `() => unknown` |  | The work the button starts: the stage leans in until it settles (a rejection lets the stage go). |
| `colors` | `GlassSweepColors` |  | The wave's colours: deep, vivid, light, pale (any CSS colour or theme token); the kit's own palette by default. |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` |  |
| `onturn` | `() => void` |  | The work is done: change what the stage shows now, and the wave uncovers it. |
| `onsettled` | `() => void` |  | The wave has crossed. |
| `children` | `Snippet` |  | The label: a GlassSwap changes it letter by letter. |

It also takes the props of `Omit<HTMLButtonAttributes, 'type'>` (from `svelte/elements`).
