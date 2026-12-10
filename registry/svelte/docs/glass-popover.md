# Glass popover

A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back. A button marked `data-glass-close` inside it closes it (its own click does the rest); so do Escape, Tab out of it and a press outside. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-popover.json`, or `npx create-bodyshell add glass-popover` in a project made by create-bodyshell
- **Import:** `import GlassPopover from '$lib/components/ui/bodyshell/GlassPopover.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--roomy">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 32px; left: 10%; width: 96px; height: 96px; border-radius: 24px; background: hsl(var(--danger)); rotate: 12deg"
    ></div>
    <div
      class="glass-shape"
      style="right: 10%; bottom: 40px; width: 64px; height: 64px; border-radius: 50%; background: hsl(var(--accent))"
    ></div>
  </div>
  <GlassPopover
    title={t('gallery.glassDemo.popover.remind')}
    description={t('gallery.glassDemo.popover.description')}
  >
    {#snippet trigger()}
      <AlarmClock aria-hidden="true" />
      <GlassSwap
        text={remindAt
          ? t(`gallery.glassDemo.popover.${remindAt}`)
          : t('gallery.glassDemo.popover.remind')}
      />
    {/snippet}
    <div class="glass-reminders">
      {#each REMINDERS as reminder (reminder.key)}
        <button
          type="button"
          class="glass-reminder"
          data-glass-close=""
          onclick={() => (remindAt = reminder.key)}
        >
          <reminder.icon aria-hidden="true" />
          {t(`gallery.glassDemo.popover.${reminder.key}`)}
        </button>
      {/each}
    </div>
  </GlassPopover>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L802), where it builds and runs; the names it uses without defining them come from that page.

## GlassPopover

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `triggerLabel` | `string` |  | The button's accessible name, when what it shows is not text. |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `onopenchange` | `(open: boolean) => void` |  | Told when it opens or closes. |
| `trigger` | `Snippet` |  | What the glass button shows: an icon and its label (a GlassSwap comes back letter by letter). |
| `children` | `Snippet` |  | The popover's content: mark the buttons that close it `data-glass-close`. |
