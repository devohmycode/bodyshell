# Context menu

A menu opened by a right click or a long press on an area: entries with icons and shortcuts, groups under a label, separators, a red tone for those that destroy, and entries that can be disabled. After the ContextMenu of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/context-menu`, or `npx create-bodyshell add context-menu` in a project made by create-bodyshell
- **Import:** `import { ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem, ContextMenuGroup, ContextMenuLabel, ContextMenuSeparator, ContextMenuShortcut } from "@/components/ui/bodyshell/context-menu"`

## Example

```tsx
<ContextMenu>
  <ContextMenuTrigger className="grid h-24 place-items-center rounded-lg border border-dashed text-sm text-muted-foreground">
    {texts.rightClick}
  </ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuGroup>
      <ContextMenuLabel>{texts.file}</ContextMenuLabel>
      <ContextMenuItem onClick={() => notify(texts.renamed)}>
        <PencilIcon />
        {texts.rename}
        <ContextMenuShortcut>F2</ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuItem onClick={() => notify(texts.copied)}>
        <CopyIcon />
        {texts.copy}
      </ContextMenuItem>
      <ContextMenuItem disabled>
        <PinIcon />
        {texts.pin}
      </ContextMenuItem>
    </ContextMenuGroup>
    <ContextMenuSeparator />
    <ContextMenuItem variant="destructive" onClick={() => notify(texts.deleted, "danger")}>
      <Trash2Icon />
      {texts.delete}
    </ContextMenuItem>
  </ContextMenuContent>
</ContextMenu>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L348), where it builds and runs; the names it uses without defining them come from that page.

## ContextMenu

It takes the props of `ContextMenuPrimitive.Root.Props` (from `@base-ui/react/context-menu`).

## ContextMenuTrigger

It takes the props of `ContextMenuPrimitive.Trigger.Props` (from `@base-ui/react/context-menu`).

## ContextMenuContent

It takes the props of `ContextMenuPrimitive.Popup.Props` (from `@base-ui/react/context-menu`).

## ContextMenuItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"default" \| "destructive"` | `"default"` |  |

It also takes the props of `ContextMenuPrimitive.Item.Props` (from `@base-ui/react/context-menu`).

## ContextMenuGroup

It takes the props of `ContextMenuPrimitive.Group.Props` (from `@base-ui/react/context-menu`).

## ContextMenuLabel

It takes the props of `ContextMenuPrimitive.GroupLabel.Props` (from `@base-ui/react/context-menu`).

## ContextMenuSeparator

It takes the props of `ContextMenuPrimitive.Separator.Props` (from `@base-ui/react/context-menu`).

## ContextMenuShortcut

It takes the props of `ComponentProps<"span">` (from `react`).
