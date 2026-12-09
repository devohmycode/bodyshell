# Glass switch

A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands. Tap it, drag it or flick it; Space and Enter toggle it. Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Switch.tsx).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-switch.json`, or `npx create-bodyshell add glass-switch` in a project made by create-bodyshell
- **Import:** `import GlassSwitch from '$lib/components/ui/bodyshell/GlassSwitch.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--column">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="bottom: 24px; left: 12%; width: 64px; height: 64px; border-radius: 50%; background: hsl(var(--warning))"
    ></div>
  </div>
  <GlassSwitch
    class="glass-demo__control"
    defaultChecked
    label={t('gallery.glassDemo.switches.notifications')}
    description={t('gallery.glassDemo.switches.banners')}
  />
  <GlassSwitch
    class="glass-demo__control"
    color="hsl(var(--warning))"
    label={t('gallery.glassDemo.switches.wifi')}
  />
  <GlassSwitch
    class="glass-demo__control"
    defaultChecked
    color="hsl(var(--danger))"
    label={t('gallery.glassDemo.switches.lowPower')}
  />
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L484), where it builds and runs; the names it uses without defining them come from that page.

## GlassSwitch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` (`bind:checked`) | `boolean` |  | Whether it is on; bind it to hold it in the page, or leave it out and the switch holds it. |
| `defaultChecked` | `boolean` | `false` | Whether it is on at first, when the switch holds it. |
| `color` | `string` | `'hsl(var(--accent))'` | The track's colour when on: a theme token by default (`hsl(var(--accent))`). |
| `label` | `string` |  | The setting's name, shown beside the switch. |
| `description` | `string` |  | A line under the label. |
| `id` | `string` |  |  |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(checked: boolean) => void` |  |  |

It also takes the props of `Omit<HTMLButtonAttributes, 'children' | 'onchange'>` (from `svelte/elements`).
