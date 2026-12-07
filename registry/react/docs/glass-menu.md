# Glass menu

A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes. One entry may hold a submenu: a card of the same glass beside its row, opened by pointing at it, Enter, Space or the right arrow (the left arrow and Escape close it). From the keys the menu opens and closes at once. Values from the liquid-glass kit (glass-menu.tsx and glass-popup.tsx).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-menu`, or `npx create-bodyshell add glass-menu` in a project made by create-bodyshell
- **Import:** `import { GlassMenu } from "@/components/ui/bodyshell/glass-menu"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[370px] items-start justify-center rounded-lg border pt-11">
  <Backdrop>
    <div className="absolute top-[30%] left-[8%] h-24 w-40 -rotate-6 rounded-2xl bg-chart-3" />
    <div className="absolute right-[8%] bottom-8 size-24 rounded-full bg-chart-5" />
  </Backdrop>
  <GlassMenu
    label={texts.menu.more}
    icon={<Ellipsis aria-hidden="true" />}
    items={[
      { label: texts.menu.save, icon: <Bookmark aria-hidden="true" /> },
      { label: texts.menu.share, icon: <Share aria-hidden="true" /> },
      { label: texts.menu.download, icon: <Download aria-hidden="true" /> },
      {
        label: texts.menu.move,
        icon: <Folder aria-hidden="true" />,
        items: [{ label: texts.menu.favourites }, { label: texts.menu.archive }, { label: texts.menu.newFolder }],
      },
      "separator",
      { label: texts.menu.delete, icon: <Trash2 aria-hidden="true" />, danger: true },
    ]}
  />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L445), where it builds and runs; the names it uses without defining them come from that page.

## GlassMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` | required | What the round glass button shows. |
| `label` | `string` | required | The button's and the menu's accessible name. |
| `items` | `readonly GlassMenuEntry[]` | required |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GlassMenuEntry

One entry of a GlassMenu: an item (one may hold a submenu's items), or a line between items.

`| { readonly label: ReactNode; readonly icon?: ReactNode; /** Shown in the destructive colour. */ readonly danger?: boolean; readonly disabled?: boolean; readonly onSelect?: () => void; /** The submenu's items: they open beside this entry. */ readonly items?: readonly GlassMenuEntry[]; } | "separator"`
