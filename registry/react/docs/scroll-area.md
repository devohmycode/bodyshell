# Scroll area

A region that scrolls under thin bars of the theme, which show while the pointer is over it or it moves. After the Scroll Area of affectUI (MIT), on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/scroll-area`, or `npx create-bodyshell add scroll-area` in a project made by create-bodyshell
- **Import:** `import { ScrollArea, ScrollBar } from "@/components/ui/bodyshell/scroll-area"`

## Example

```tsx
<ScrollArea className="h-32 rounded-lg border" viewportClassName="p-3">
  <ul className="grid gap-2 text-sm">
    {texts.changes.map((change) => (
      <li key={change}>{change}</li>
    ))}
  </ul>
</ScrollArea>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L334), where it builds and runs; the names it uses without defining them come from that page.

## ScrollArea

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `viewportClassName` | `string` |  | For the box that scrolls: a maximum height, a padding. |

It also takes the props of `ScrollAreaPrimitive.Root.Props` (from `@base-ui/react/scroll-area`).

## ScrollBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `ScrollAreaPrimitive.Scrollbar.Props["orientation"]` | `"vertical"` |  |

It also takes the props of `ScrollAreaPrimitive.Scrollbar.Props` (from `@base-ui/react/scroll-area`).
