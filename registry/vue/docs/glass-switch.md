# Glass switch

A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands. Tap it, drag it or flick it; Space and Enter toggle it. Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Switch.tsx).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-switch`, or `npx create-bodyshell add glass-switch` in a project made by create-bodyshell
- **Import:** `import GlassSwitch from '@/components/ui/bodyshell/GlassSwitch.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--column">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="
        bottom: 24px;
        left: 12%;
        width: 64px;
        height: 64px;
        border-radius: 50%;
        background: hsl(var(--warning));
      "
    />
  </div>
  <GlassSwitch
    class="glass-demo__control"
    default-checked
    :label="t('gallery.glassDemo.switches.notifications')"
    :description="t('gallery.glassDemo.switches.banners')"
  />
  <GlassSwitch
    class="glass-demo__control"
    color="hsl(var(--warning))"
    :label="t('gallery.glassDemo.switches.wifi')"
  />
  <GlassSwitch
    class="glass-demo__control"
    default-checked
    color="hsl(var(--danger))"
    :label="t('gallery.glassDemo.switches.lowPower')"
  />
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L631), where it builds and runs; the names it uses without defining them come from that page.

## GlassSwitch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `boolean` | `undefined` | Whether it is on, when the page holds it (v-model). |
| `defaultChecked` | `boolean` | `false` | Whether it is on at first, when the switch holds it. |
| `color` | `string` | `'hsl(var(--accent))'` | The track's colour when on: a theme token by default (`hsl(var(--accent))`). |
| `label` | `string` | `undefined` | The setting's name, shown beside the switch. |
| `description` | `string` | `undefined` | A line under the label. |
| `id` | `string` | `undefined` |  |
| `disabled` | `boolean` | `false` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` |  |
