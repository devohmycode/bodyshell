# Glass toast

Toasts of liquid glass on a GlassStage: news that arrives on the stage. The stage leans in towards where the toast will stand, the toast comes up out of it on a spring, and a ripple runs out as the stage lets go. Toasts pile up behind the newest; press the pile and it opens into a list. Swipe one to the right to dismiss it, press its action, or focus it and press Escape; each leaves on its own after 5 s, paused while the pointer is over them. The toaster stands at the stage's top right: put it straight in its GlassStage, and call `notify` through a template ref. Values from the liquid-glass kit (glass-toast.tsx, and glass-gather.ts as formulas in the lens's lean).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-toast`, or `npx create-bodyshell add glass-toast` in a project made by create-bodyshell
- **Import:** `import GlassToast from '@/components/ui/bodyshell/GlassToast.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--news">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 20%; left: 8%; width: 112px; height: 112px; border-radius: 50%; background: hsl(var(--warning))"
    />
    <div
      class="glass-shape"
      style="
        right: 6%;
        bottom: 30%;
        width: 160px;
        height: 80px;
        border-radius: 16px;
        background: hsl(var(--danger));
        rotate: -12deg;
      "
    />
  </div>
  <GlassButton :cover="0.6" class="glass-demo__notify" @click="notify">
    <Bell aria-hidden="true" />
    {{ t('gallery.glassDemo.toast.notify') }}
  </GlassButton>
  <GlassToast ref="toaster" :label="t('gallery.glassDemo.toast.region')" :labels="toastLabels" />
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L1176), where it builds and runs; the names it uses without defining them come from that page.

## GlassToast

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | The region's accessible name. |
| `labels` | `{ readonly title: string; readonly showLess: string; readonly clear: string }` | required | The list's header and its buttons. |

## Types

The same file exports them.

### GlassToast

One piece of news: a title, a line under it, and an action that dismisses it.

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` |  |
| `description?` | `string` |  |
| `action?` | `{ readonly label: string; readonly onClick?: () => void }` |  |
| `said?` | `string` | What a screen reader says when it arrives; the title by default. |
