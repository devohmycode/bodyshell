# Glass checkbox

A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round. Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Checkbox.tsx).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-checkbox.json`, or `npx create-bodyshell add glass-checkbox` in a project made by create-bodyshell
- **Import:** `import GlassCheckbox from '$lib/components/ui/bodyshell/GlassCheckbox.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--column">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 24px; right: 14%; width: 96px; height: 48px; border-radius: 999px; background: hsl(var(--icon))"
    ></div>
  </div>
  <GlassCheckbox
    class="glass-demo__control"
    defaultChecked
    label={t('gallery.glassDemo.checkboxes.remember')}
  />
  <GlassCheckbox
    class="glass-demo__control"
    shape="circle"
    label={t('gallery.glassDemo.checkboxes.circle')}
  />
  <GlassCheckbox
    class="glass-demo__control"
    defaultChecked
    color="hsl(var(--icon))"
    label={t('gallery.glassDemo.checkboxes.copy')}
  />
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L515), where it builds and runs; the names it uses without defining them come from that page.

## GlassCheckbox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` (`bind:checked`) | `boolean` |  | Whether it is checked; bind it to hold it in the page, or leave it out and the checkbox holds it. |
| `defaultChecked` | `boolean` | `false` | Whether it is checked at first, when the checkbox holds it. |
| `color` | `string` | `'hsl(var(--accent))'` | The box's colour when checked: a theme token by default (`hsl(var(--accent))`). |
| `shape` | `'square' \| 'circle'` | `'square'` |  |
| `label` | `string` |  | What it is for, shown beside it. |
| `id` | `string` |  |  |
| `disabled` | `boolean` | `false` |  |
| `onchange` | `(checked: boolean) => void` |  |  |

It also takes the props of `Omit<HTMLButtonAttributes, 'children' | 'onchange'>` (from `svelte/elements`).
