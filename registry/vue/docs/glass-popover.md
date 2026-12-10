# Glass popover

A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back. A button marked `data-glass-close` inside it closes it (its own click does the rest); so do Escape, Tab out of it and a press outside. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-popover`, or `npx create-bodyshell add glass-popover` in a project made by create-bodyshell
- **Import:** `import GlassPopover from '@/components/ui/bodyshell/GlassPopover.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--roomy">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="
        top: 32px;
        left: 10%;
        width: 96px;
        height: 96px;
        border-radius: 24px;
        background: hsl(var(--danger));
        rotate: 12deg;
      "
    />
    <div
      class="glass-shape"
      style="
        right: 10%;
        bottom: 40px;
        width: 64px;
        height: 64px;
        border-radius: 50%;
        background: hsl(var(--accent));
      "
    />
  </div>
  <GlassPopover
    :title="t('gallery.glassDemo.popover.remind')"
    :description="t('gallery.glassDemo.popover.description')"
  >
    <template #trigger>
      <AlarmClock aria-hidden="true" />
      <GlassSwap
        :text="remindAt ? t(`gallery.glassDemo.popover.${remindAt}`) : t('gallery.glassDemo.popover.remind')"
      />
    </template>
    <div class="glass-reminders">
      <button
        v-for="reminder in REMINDERS"
        :key="reminder.key"
        type="button"
        class="glass-reminder"
        data-glass-close=""
        @click="remindAt = reminder.key"
      >
        <component :is="reminder.icon" aria-hidden="true" />
        {{ t(`gallery.glassDemo.popover.${reminder.key}`) }}
      </button>
    </div>
  </GlassPopover>
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L984), where it builds and runs; the names it uses without defining them come from that page.

## GlassPopover

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `triggerLabel` | `string` | `undefined` | The button's accessible name, when what it shows is not text. |
| `title` | `string` | required |  |
| `description` | `string` | `undefined` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `openChange` | `open: boolean` | Told when it opens or closes. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `trigger` |  | What the glass button shows: an icon and its label (a GlassSwap comes back letter by letter). |
| `default` |  | The popover's content: mark the buttons that close it `data-glass-close`. |
