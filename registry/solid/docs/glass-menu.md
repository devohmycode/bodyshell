# Glass menu

A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes.

## Installing

```bash
npx create-bodyshell add glass-menu                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-menu.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-menu.tsx`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/GlassSections.tsx`, line 668:

```tsx
<GlassStage class="flex h-[370px] items-start justify-center rounded-lg border pt-11">
  <Backdrop>
    <div class="absolute top-[30%] left-[8%] h-24 w-40 -rotate-6 rounded-2xl bg-chart-3" />
    <div class="absolute right-[8%] bottom-8 size-24 rounded-full bg-chart-5" />
  </Backdrop>
  <GlassMenu
    label={texts().menu.more}
    icon={<EllipsisIcon aria-hidden="true" />}
    items={[
      { label: texts().menu.save, icon: BookmarkIcon },
      { label: texts().menu.share, icon: ShareIcon },
      { label: texts().menu.download, icon: DownloadIcon },
      {
        label: texts().menu.move,
        icon: FolderIcon,
        items: [
          { label: texts().menu.favourites },
          { label: texts().menu.archive },
          { label: texts().menu.newFolder },
        ],
      },
      "separator",
      { label: texts().menu.delete, icon: TrashIcon, danger: true },
    ]}
  />
</GlassStage>
```
