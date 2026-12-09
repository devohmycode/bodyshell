# Glass dropdown menu

A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass. The press throws the button down; the menu comes down from above and settles, and folds back into the button when it closes. From the keys it opens and closes at once: arrows, Home, End, a letter, Enter or Space to choose, Escape to close. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-dropdown-menu`, or `npx create-bodyshell add glass-dropdown-menu` in a project made by create-bodyshell
- **Import:** `import { GlassDropdownMenu } from "@/components/ui/bodyshell/glass-dropdown-menu"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[330px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute top-6 right-[14%] size-20 rounded-full bg-chart-2" />
    <div className="absolute bottom-6 left-[12%] h-14 w-32 rounded-full bg-chart-7" />
  </Backdrop>
  <GlassDropdownMenu
    label={texts.dropdown.options}
    trigger={
      <>
        <GlassSwap>{texts.dropdown.options}</GlassSwap>
        <ChevronDown aria-hidden="true" className="text-muted-foreground" />
      </>
    }
    items={[
      { label: texts.dropdown.rename, icon: <Pencil aria-hidden="true" /> },
      { label: texts.dropdown.duplicate, icon: <Copy aria-hidden="true" /> },
      { label: texts.dropdown.share, icon: <Share aria-hidden="true" /> },
      "separator",
      { label: texts.dropdown.delete, icon: <Trash2 aria-hidden="true" />, danger: true },
    ]}
  />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L389), where it builds and runs; the names it uses without defining them come from that page.

## GlassDropdownMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `trigger` | `ReactNode` | required | What the glass button shows: its label (a GlassSwap comes back letter by letter) and an icon. |
| `triggerLabel` | `string` |  | The button's accessible name, when what it shows is not text. |
| `label` | `string` | required | The menu's accessible name. |
| `items` | `readonly GlassMenuItem[]` | required |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GlassMenuItem

One entry of a glass menu: an item, or a line between items.

`| { readonly label: ReactNode; readonly icon?: ReactNode; /** Shown in the destructive colour. */ readonly danger?: boolean; readonly disabled?: boolean; readonly onSelect?: () => void; } | "separator"`
