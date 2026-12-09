# Tooltip

A short hint beside what the pointer or the focus is on. One provider around the application lets a second hint open at once after a first. After the Tooltip of affectUI and of beUI (MIT), on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/tooltip`, or `npx create-bodyshell add tooltip` in a project made by create-bodyshell
- **Import:** `import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/bodyshell/tooltip"`

## Example

```tsx
<Tooltip>
  <TooltipTrigger render={<Button variant="outline" size="sm" />}>{texts.hover}</TooltipTrigger>
  <TooltipContent>{texts.savesDraft}</TooltipContent>
</Tooltip>
<Tooltip>
  <TooltipTrigger
    render={<Button variant="outline" size="icon-sm" aria-label={texts.new} />}
  >
    <PlusIcon />
  </TooltipTrigger>
  <TooltipContent side="right">
    {texts.new}
    <Kbd className="border-background/30 bg-background/15 text-background">Ctrl N</Kbd>
  </TooltipContent>
</Tooltip>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L244), where it builds and runs; the names it uses without defining them come from that page.

## TooltipProvider

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `delay` | `TooltipPrimitive.Provider.Props["delay"]` | `300` |  |

It also takes the props of `TooltipPrimitive.Provider.Props` (from `@base-ui/react/tooltip`).

## Tooltip

It takes the props of `TooltipPrimitive.Root.Props` (from `@base-ui/react/tooltip`).

## TooltipTrigger

It takes the props of `TooltipPrimitive.Trigger.Props` (from `@base-ui/react/tooltip`).

## TooltipContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `align` | `TooltipPrimitive.Positioner.Props["align"]` | `"center"` |  |
| `side` | `TooltipPrimitive.Positioner.Props["side"]` | `"top"` |  |
| `sideOffset` | `TooltipPrimitive.Positioner.Props["sideOffset"]` | `6` |  |

It also takes the props of `TooltipPrimitive.Popup.Props` (from `@base-ui/react/tooltip`).
