# Dropdown menu

A menu that drops from a button: items, check boxes and radio choices, groups under a label, separators and shortcuts. The highlight glides from item to item as the pointer or the arrow keys move.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/dropdown-menu.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/dropdown-menu.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 393:

```tsx
<DropdownMenu placement="bottom-start">
  <DropdownMenuTrigger
    class={buttonVariants({ variant: "outline", size: "icon" })}
    aria-label={t().gallery.overlays.actions}
    title={t().gallery.overlays.actions}
  >
    <EllipsisIcon aria-hidden="true" />
  </DropdownMenuTrigger>
  <DropdownMenuContent class="min-w-52">
    <DropdownMenuGroup>
      <DropdownMenuLabel>{t().gallery.overlays.project}</DropdownMenuLabel>
      <DropdownMenuItem>
        <PencilIcon aria-hidden="true" />
        {t().gallery.overlays.renameItem}
        <DropdownMenuShortcut>{RENAME_KEY}</DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuItem>
        <CopyIcon aria-hidden="true" />
        {t().gallery.overlays.duplicate}
      </DropdownMenuItem>
    </DropdownMenuGroup>
    <DropdownMenuSeparator />
    <DropdownMenuCheckboxItem checked={grid()} onChange={setGrid}>
      {t().gallery.overlays.showGrid}
    </DropdownMenuCheckboxItem>
    <DropdownMenuCheckboxItem checked={hidden()} onChange={setHidden}>
      {t().gallery.overlays.showHidden}
    </DropdownMenuCheckboxItem>
    <DropdownMenuItem disabled>{t().gallery.overlays.moveItem}</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem class="text-destructive focus:text-destructive">
      <Trash2Icon aria-hidden="true" />
      {t().gallery.overlays.deleteItem}
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```
