# Glass dialog

A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. The pane rises a little past its size, then settles, while the stage dims behind it and the button fades out. Escape and a press outside ask to close it; focus stays in the pane while it is open, and goes back to the button after. A button marked `data-glass-close` lets in the soft light of a choice where it is pressed. The pane and the dim cover the stage: put the dialog straight in its GlassStage. Values from the liquid-glass kit (glass-dialog.tsx, the Card's glass).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-dialog.json`, or `npx create-bodyshell add glass-dialog` in a project made by create-bodyshell
- **Import:** `import GlassDialog from '$lib/components/ui/bodyshell/GlassDialog.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 32px; left: 14%; width: 128px; height: 80px; border-radius: 16px; background: hsl(var(--success)); rotate: -6deg"
    ></div>
    <div
      class="glass-shape"
      style="right: 12%; bottom: 24px; width: 80px; height: 80px; border-radius: 50%; background: hsl(var(--warning))"
    ></div>
  </div>
  <GlassDialog
    bind:open={() => renaming, openRename}
    title={t('gallery.glassDemo.dialog.title')}
    description={t('gallery.glassDemo.dialog.description')}
  >
    {#snippet trigger()}
      <Pencil aria-hidden="true" />
      <GlassSwap text={shownName} />
    {/snippet}
    <form class="glass-rename" onsubmit={rename}>
      <input
        bind:value={draft}
        class="glass-rename__field"
        name="name"
        aria-label={t('gallery.glassDemo.dialog.field')}
        required
      />
      <div class="glass-rename__choices">
        <button
          type="button"
          class="glass-rename__choice"
          data-glass-close=""
          onclick={() => (renaming = false)}
        >
          {t('gallery.glassDemo.dialog.cancel')}
        </button>
        <button
          type="submit"
          class="glass-rename__choice glass-rename__choice--save"
          data-glass-close=""
        >
          {t('gallery.glassDemo.dialog.save')}
        </button>
      </div>
    </form>
  </GlassDialog>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L701), where it builds and runs; the names it uses without defining them come from that page.

## GlassDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (`bind:open`) | `boolean` | required | Whether the pane is open (bind:open). |
| `triggerLabel` | `string` |  | The button's accessible name, when what it shows is not text. |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `trigger` | `Snippet` |  | What the glass button that opens it shows: an icon and a label (a GlassSwap changes it letter by letter). |
| `children` | `Snippet` |  | The pane's content, under its title: mark the buttons that close it `data-glass-close`. |

It also takes the props of `Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'role' | 'children'>` (from `svelte/elements`).
