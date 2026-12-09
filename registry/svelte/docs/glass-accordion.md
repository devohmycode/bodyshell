# Glass accordion

An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room. The label leaves at once, the content rises in 150 ms later, and the card takes the soft light of a choice as it opens. While one is open, glass buttons step to the card before or after it and close it (Escape closes it too). Up to five items; the close button sits at the stage's top right, so put the accordion straight in its GlassStage. `panel(value)` draws the content of each item. Values from the liquid-glass kit (glass-accordion.tsx).

- **Module:** `glass` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/glass-accordion.json`, or `npx create-bodyshell add glass-accordion` in a project made by create-bodyshell
- **Import:** `import GlassAccordion from '$lib/components/ui/bodyshell/GlassAccordion.svelte'`
- **Brings along:** `glass-stage`

## Example

```svelte
<GlassStage class="glass-demo glass-demo--taller">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 32px; right: 20%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--muted))"
    ></div>
    <div
      class="glass-shape"
      style="bottom: 24px; left: 30%; width: 176px; height: 64px; border-radius: 999px; background: hsl(var(--success))"
    ></div>
  </div>
  <GlassAccordion
    items={steps}
    label={t('gallery.glassDemo.accordion.label')}
    labels={stepLabels}
  >
    {#snippet panel(value)}
      {@const step = STEPS.find((key) => key === value) ?? STEPS[0]}
      <p class="glass-step">
        <b>{t(`gallery.glassDemo.accordion.steps.${step}.title`)}.</b>
        {t(`gallery.glassDemo.accordion.steps.${step}.text`)}
      </p>
    {/snippet}
  </GlassAccordion>
</GlassStage>
```

From [`templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryGlassDemos.svelte#L895), where it builds and runs; the names it uses without defining them come from that page.

## GlassAccordion

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly GlassAccordionItem[]` | required |  |
| `label` | `string` | required | The list's accessible name. |
| `labels` | `{ readonly previous: string; readonly next: string; readonly close: string }` | required | The buttons' accessible names. |
| `value` (`bind:value`) | `string \| null` |  | The open item, or null; bind it to hold it in the page, or leave it out and the accordion holds it. |
| `defaultValue` | `string` |  | The item open at first. |
| `panel` | `Snippet<[string]>` | required | Draws the card of the item whose value it is given. |
| `onchange` | `(value: string \| null) => void` |  |  |

## Types

The same file exports them.

### GlassAccordionItem

One item of a GlassAccordion: the pill's label and icon; the `panel` snippet draws the card it grows into.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `icon?` | `LucideIcon` |  |
