# Glass dropdown menu

A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass.

## Installing

```bash
npx create-bodyshell add glass-dropdown-menu                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-dropdown-menu.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-dropdown-menu.tsx`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 579:

```tsx
<GlassStage class="flex h-[330px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div class="absolute top-6 right-[14%] size-20 rounded-full bg-chart-2" />
    <div class="absolute bottom-6 left-[12%] h-14 w-32 rounded-full bg-chart-7" />
  </Backdrop>
  <GlassDropdownMenu
    label={texts().dropdown.options}
    trigger={
      <>
        <GlassSwap>{texts().dropdown.options}</GlassSwap>
        <ChevronDownIcon aria-hidden="true" class="text-muted-foreground" />
      </>
    }
    items={[
      { label: texts().dropdown.rename, icon: PencilIcon },
      { label: texts().dropdown.duplicate, icon: CopyIcon },
      { label: texts().dropdown.share, icon: ShareIcon },
      "separator",
      { label: texts().dropdown.delete, icon: TrashIcon, danger: true },
    ]}
  />
</GlassStage>
```
