# Glass accordion tiles

An accordion of liquid glass tiles on a GlassStage: a block of tiles that part.

## Installing

```bash
npx create-bodyshell add glass-accordion-tiles                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-accordion-tiles.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-accordion-tiles.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/GlassSections.tsx`, line 1236:

```tsx
<GlassStage class="flex h-[330px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div class="absolute top-6 left-[8%] size-24 rounded-full bg-chart-4" />
    <div class="absolute right-[6%] bottom-10 h-20 w-36 rotate-12 rounded-2xl bg-chart-5" />
  </Backdrop>
  <GlassAccordionTiles
    defaultValue="0"
    items={texts().tiles.items.map((item, index) => ({
      value: String(index),
      title: item.title,
      content: <p>{item.text}</p>,
    }))}
  />
</GlassStage>
```
