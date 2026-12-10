# Glass action button

A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done. Its label changes letter by letter (idle, pending, done) and a screen reader hears each state. Values from the liquid-glass kit (see shared/glass).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-action-button`, or `npx create-bodyshell add glass-action-button` in a project made by create-bodyshell
- **Import:** `import GlassActionButton from '@/components/ui/bodyshell/GlassActionButton.vue'`
- **Brings along:** `glass-stage`, `glass-swap`

## Example

```vue
<GlassStage class="glass-demo">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 10%; right: 8%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--success))"
    />
    <div class="glass-shape glass-stripes" />
  </div>
  <GlassActionButton :labels="actionLabels" :on-action="simulate" />
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L515), where it builds and runs; the names it uses without defining them come from that page.

## GlassActionButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `labels` | `{ readonly idle: string; readonly pending: string; readonly success: string }` | required | What the button says while idle, while the action runs and once it is done. |
| `onAction` | `() => Promise<unknown> \| void` | required | The action; the button stays pending until the promise it returns settles, and says it is done if it resolves. |
