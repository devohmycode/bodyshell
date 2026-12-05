# Hover card

A card of richer content that opens beside an element, most often a link, when the pointer rests on it or the focus comes, after a short delay, on the side chosen. After the HoverCard of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/hover-card`, or `npx create-bodyshell add hover-card` in a project made by create-bodyshell
- **Import:** `import { HoverCard, HoverCardTrigger, HoverCardContent } from "@/components/ui/bodyshell/hover-card"`

## Example

```tsx
<p className="text-sm">
  Built on{" "}
  <HoverCard>
    <HoverCardTrigger href="https://base-ui.com" className="font-medium underline underline-offset-4">
      Base UI
    </HoverCardTrigger>
    <HoverCardContent>
      <p className="font-medium">Base UI</p>
      <p className="text-muted-foreground">Unstyled components for accessible interfaces.</p>
    </HoverCardContent>
  </HoverCard>
  .
</p>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L321), where it builds and runs; the names it uses without defining them come from that page.

## HoverCard

It takes the props of `PreviewCard.Root.Props` (from `@base-ui/react/preview-card`).

## HoverCardTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `delay` | `PreviewCard.Trigger.Props["delay"]` | `400` |  |
| `closeDelay` | `PreviewCard.Trigger.Props["closeDelay"]` | `150` |  |

It also takes the props of `PreviewCard.Trigger.Props` (from `@base-ui/react/preview-card`).

## HoverCardContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `side` | `PreviewCard.Positioner.Props["side"]` | `"bottom"` |  |
| `align` | `PreviewCard.Positioner.Props["align"]` | `"center"` |  |
| `sideOffset` | `PreviewCard.Positioner.Props["sideOffset"]` | `6` |  |
| `alignOffset` | `PreviewCard.Positioner.Props["alignOffset"]` | `0` |  |

It also takes the props of `PreviewCard.Popup.Props` (from `@base-ui/react/preview-card`).
