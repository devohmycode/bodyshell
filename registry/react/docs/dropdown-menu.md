# Dropdown menu

A menu that drops from a button: items, check boxes and radio choices, groups under a label, separators and shortcuts. The highlight glides from item to item as the pointer or the arrow keys move.

- **Module:** `core` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/dropdown-menu`, or `npx create-bodyshell add dropdown-menu` in a project made by create-bodyshell
- **Import:** `import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut } from "@/components/ui/bodyshell/dropdown-menu"`

## Example

```tsx
<DropdownMenu>
  <DropdownMenuTrigger
    render={<Button variant="outline" size="icon" aria-label={texts.actions} title={texts.actions} />}
  >
    <MoreHorizontalIcon />
  </DropdownMenuTrigger>
  <DropdownMenuContent align="start" className="min-w-52">
    <DropdownMenuGroup>
      <DropdownMenuLabel>{texts.project}</DropdownMenuLabel>
      <DropdownMenuItem>
        <PencilIcon />
        {texts.rename}
        <DropdownMenuShortcut>F2</DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem>
        <CopyIcon />
        {texts.duplicate}
      </DropdownMenuItem>
    </DropdownMenuGroup>
    <DropdownMenuSeparator />
    <DropdownMenuCheckboxItem checked={grid} onCheckedChange={setGrid}>
      {texts.showGrid}
    </DropdownMenuCheckboxItem>
    <DropdownMenuCheckboxItem checked={hidden} onCheckedChange={setHidden}>
      {texts.showHidden}
    </DropdownMenuCheckboxItem>
    <DropdownMenuItem disabled>{texts.move}</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem className="text-destructive focus:text-destructive">
      <Trash2Icon />
      {texts.delete}
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L378), where it builds and runs; the names it uses without defining them come from that page.

## DropdownMenu

It takes the props of `MenuPrimitive.Root.Props` (from `@base-ui/react/menu`).

## DropdownMenuTrigger

It takes the props of `MenuPrimitive.Trigger.Props` (from `@base-ui/react/menu`).

## DropdownMenuContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `align` | `MenuPrimitive.Positioner.Props["align"]` | `"start"` |  |
| `alignOffset` | `MenuPrimitive.Positioner.Props["alignOffset"]` | `0` |  |
| `side` | `MenuPrimitive.Positioner.Props["side"]` | `"bottom"` |  |
| `sideOffset` | `MenuPrimitive.Positioner.Props["sideOffset"]` | `4` |  |

It also takes the props of `MenuPrimitive.Popup.Props` (from `@base-ui/react/menu`).

## DropdownMenuItem

It takes the props of `MenuPrimitive.Item.Props` (from `@base-ui/react/menu`).

## DropdownMenuCheckboxItem

It takes the props of `MenuPrimitive.CheckboxItem.Props` (from `@base-ui/react/menu`).

## DropdownMenuRadioGroup

It takes the props of `MenuPrimitive.RadioGroup.Props` (from `@base-ui/react/menu`).

## DropdownMenuRadioItem

It takes the props of `MenuPrimitive.RadioItem.Props` (from `@base-ui/react/menu`).

## DropdownMenuGroup

It takes the props of `MenuPrimitive.Group.Props` (from `@base-ui/react/menu`).

## DropdownMenuLabel

It takes the props of `MenuPrimitive.GroupLabel.Props` (from `@base-ui/react/menu`).

## DropdownMenuSeparator

It takes the props of `MenuPrimitive.Separator.Props` (from `@base-ui/react/menu`).

## DropdownMenuShortcut

It takes the props of `React.ComponentProps<"span">`.
