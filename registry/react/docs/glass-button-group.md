# Glass button group

A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused. Bodies are of inverse, surface or clear glass; clear glass turns its text light over a dark picture. Values from the liquid-glass kit.

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-button-group`, or `npx create-bodyshell add glass-button-group` in a project made by create-bodyshell
- **Import:** `import { GlassButtonGroup, GlassButtonGroupBody, GlassButtonGroupItem } from "@/components/ui/bodyshell/glass-button-group"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute inset-0 grid grid-cols-6">
      <div className="bg-chart-2" />
      <div className="bg-background" />
      <div className="bg-chart-1" />
      <div className="bg-foreground" />
      <div className="bg-chart-4" />
      <div className="bg-muted" />
    </div>
  </Backdrop>
  <GlassButtonGroup label={texts.group.label}>
    <GlassButtonGroupBody material="inverse">
      <GlassButtonGroupItem icon={<ArrowLeft aria-hidden="true" />} label={texts.group.back} reveal />
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="surface">
      <GlassButtonGroupItem icon={<Archive aria-hidden="true" />} label={texts.group.archive} reveal keep />
      <GlassButtonGroupItem icon={<Flag aria-hidden="true" />} label={texts.group.report} reveal keep />
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="clear">
      <GlassButtonGroupItem icon={<Clock aria-hidden="true" />} label={texts.group.snooze} reveal />
    </GlassButtonGroupBody>
    <GlassButtonGroupBody material="surface">
      <GlassButtonGroupItem icon={<Ellipsis aria-hidden="true" />} label={texts.group.more} />
    </GlassButtonGroupBody>
  </GlassButtonGroup>
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L948), where it builds and runs; the names it uses without defining them come from that page.

## GlassButtonGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | What the toolbar is called for a screen reader. |

It also takes the props of `Omit<ComponentProps<"div">, "role">` (from `react`).

## GlassButtonGroupBody

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `material` | `Material` | `"surface"` | The body's glass: inverse (the text colour), surface (the card's, default) or clear. |

It also takes the props of `ComponentProps<"div">` (from `react`).

## GlassButtonGroupItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` | required | The item's icon. |
| `label` | `string` | required | Its name, and the word it opens into when `reveal` is set. |
| `reveal` | `boolean` | `false` | Opens into its word while pointed at or focused from the keyboard. |
| `keep` | `boolean` | `false` | Stays open while the stage is wide enough. |

It also takes the props of `Omit<ComponentProps<"button">, "children">` (from `react`).
