# Glass toast

One piece of news: a title, a line under it, and an action that dismisses it.

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-toast.json`, or `npx create-bodyshell add glass-toast` in a project made by create-bodyshell
- **Import:** `import GlassToast from '$lib/components/ui/bodyshell/GlassToast.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--news">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 20%; left: 8%; width: 112px; height: 112px; border-radius: 50%; background: hsl(var(--warning))"
    ></div>
    <div
      class="glass-shape"
      style="right: 6%; bottom: 30%; width: 160px; height: 80px; border-radius: 16px; background: hsl(var(--danger)); rotate: -12deg"
    ></div>
  </div>
  <GlassButton cover={0.6} class="glass-demo__notify" onclick={notify}>
    <Bell aria-hidden="true" />
    {t('gallery.glassDemo.toast.notify')}
  </GlassButton>
  <GlassToast
    bind:this={toaster}
    label={t('gallery.glassDemo.toast.region')}
    labels={toastLabels}
  />
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L950), where it builds and runs; the names it uses without defining them come from that page.

## GlassToast

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | The region's accessible name. |
| `labels` | `{ readonly title: string; readonly showLess: string; readonly clear: string }` | required | The list's header and its buttons. |

It also takes the props of `Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'children'>` (from `svelte/elements`).

## Types

The same file exports them.

### GlassToastItem

One piece of news: a title, a line under it, and an action that dismisses it.

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` |  |
| `description?` | `string` |  |
| `action?` | `{ readonly label: string; readonly onclick?: () => void }` |  |
| `said?` | `string` | What a screen reader says when it arrives; the title by default. |
