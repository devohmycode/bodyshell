# Glass accordion tiles

An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. One spring per tile (stiffness 300, damping 20) drives its panel's height, its margins and its corners: an open tile stands 10 px clear of its neighbours, rounded all round, and the neighbours round the corners facing it. Up to eight tiles. Values from the liquid-glass kit (glass-accordion.tsx, its tiles).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-accordion-tiles`, or `npx create-bodyshell add glass-accordion-tiles` in a project made by create-bodyshell
- **Import:** `import { GlassAccordionTiles } from "@/components/ui/bodyshell/glass-accordion-tiles"`
- **Brings along:** `glass-stage`

## Example

```tsx
<GlassStage className="flex h-[330px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute top-6 left-[8%] size-24 rounded-full bg-chart-4" />
    <div className="absolute right-[6%] bottom-10 h-20 w-36 rotate-12 rounded-2xl bg-chart-5" />
  </Backdrop>
  <GlassAccordionTiles
    defaultValue="0"
    items={texts.tiles.items.map((item, index) => ({
      value: String(index),
      title: item.title,
      content: <p>{item.text}</p>,
    }))}
  />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L1134), where it builds and runs; the names it uses without defining them come from that page.

## GlassAccordionTiles

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly GlassAccordionTile[]` | required |  |
| `value` | `string \| null` |  | The open tile, or null; when the page holds it. |
| `defaultValue` | `string` |  | The tile open at first. |
| `onValueChange` | `(value: string \| null) => void` |  |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### GlassAccordionTile

One tile of a GlassAccordionTiles: its question and its answer.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `title` | `ReactNode` |  |
| `content` | `ReactNode` |  |
