# Glass stage

A stage for liquid glass: its children are what the glass lies over, and the glass components inside it draw on one canvas over a picture of them in WebGL2. The glass bends, magnifies and frosts it. The picture is the stage's own markup and the app's stylesheets painted as an image (an SVG foreignObject), taken again when the stage changes size, when what lies under the glass changes and when the theme changes. The page's web fonts are put into the picture; images and anything loaded from another address are not. The glass components mark their own elements `data-glass-skip`: they keep their place in the picture but show nothing there. Without WebGL2 the stage sets `data-glass="css"` and the components fall back on CSS (`data-glass` is `wait` until the first picture is ready, then `ready`).

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-stage`, or `npx create-bodyshell add glass-stage` in a project made by create-bodyshell
- **Import:** `import { GlassStage } from "@/components/ui/bodyshell/glass-stage"`

## Example

```tsx
<GlassStage className="flex h-80 items-center justify-center gap-2.5 rounded-lg border">
  <Backdrop>
    <div className="absolute top-[12%] left-[8%] size-28 rounded-full bg-chart-1" />
    <div className="absolute top-[52%] left-[30%] h-24 w-40 -rotate-12 rounded-2xl bg-chart-2" />
    <div className="absolute top-[14%] right-[10%] size-32 rounded-3xl bg-chart-3" />
    <div className="absolute right-[22%] bottom-[10%] size-20 rounded-full bg-chart-4" />
    <div className="absolute bottom-[8%] left-[6%] h-10 w-24 rounded-md bg-foreground" />
  </Backdrop>
  <GlassButton className="h-16 w-50" onClick={() => answer(0)}>
    <GlassSwap>{done[0] ? texts.done : texts.rest}</GlassSwap>
  </GlassButton>
  <GlassButton className="size-16 px-0" aria-label={done[1] ? texts.added : texts.add} onClick={() => answer(1)}>
    <GlassSwap swapKey={done[1] ? "check" : "plus"}>{done[1] ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}</GlassSwap>
  </GlassButton>
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L91), where it builds and runs; the names it uses without defining them come from that page.

## GlassStage

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `preset` | `LensPreset` | `"clear"` | The look of glass the components do not set themselves: clear (default), frosted or thick. |

It also takes the props of `ComponentProps<"div">` (from `react`).
