# Popover

A floating card that opens beside its trigger, for more than a hint: a short form, details or a list. Where it is shown as a sheet, a backdrop dims the page behind it.

- **Module:** `core` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/popover`, or `npx create-bodyshell add popover` in a project made by create-bodyshell
- **Import:** `import { Popover, PopoverTrigger, PopoverBackdrop, PopoverContent } from "@/components/ui/bodyshell/popover"`

## Example

```tsx
<Popover>
  <PopoverTrigger render={<Button variant="outline" />}>{texts.openPopover}</PopoverTrigger>
  <PopoverContent align="start">
    <p className="font-medium">{texts.share}</p>
    <p className="text-muted-foreground">{texts.shareText}</p>
    <Input readOnly value={SHARE_LINK} aria-label={texts.shareLink} />
  </PopoverContent>
</Popover>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L415), where it builds and runs; the names it uses without defining them come from that page.

## Popover

It takes the props of `PopoverPrimitive.Root.Props` (from `@base-ui/react/popover`).

## PopoverTrigger

It takes the props of `PopoverPrimitive.Trigger.Props` (from `@base-ui/react/popover`).

## PopoverBackdrop

It takes the props of `PopoverPrimitive.Backdrop.Props` (from `@base-ui/react/popover`).

## PopoverContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `align` | `PopoverPrimitive.Positioner.Props["align"]` | `"center"` |  |
| `alignOffset` | `PopoverPrimitive.Positioner.Props["alignOffset"]` | `0` |  |
| `side` | `PopoverPrimitive.Positioner.Props["side"]` | `"bottom"` |  |
| `sideOffset` | `PopoverPrimitive.Positioner.Props["sideOffset"]` | `4` |  |
| `positionerClassName` | `string` |  | For a popover that is placed otherwise on some screens, such as a sheet. |

It also takes the props of `PopoverPrimitive.Popup.Props` (from `@base-ui/react/popover`).
