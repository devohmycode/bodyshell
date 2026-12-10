# Glass stage

A stage for liquid glass: its children are what the glass lies over, and the glass components inside it draw on one canvas over a picture of them in WebGL2. The glass bends, magnifies and frosts it. The picture is the stage's own markup and the app's stylesheets painted as an image (an SVG foreignObject), taken again when the stage changes size, when what lies under the glass changes and when the theme changes. The page's web fonts are put into the picture; images and anything loaded from another address are not. The glass components mark their own elements `data-glass-skip`: they keep their place in the picture but show nothing there. Without WebGL2 the stage sets `data-glass="css"` and the components fall back on CSS (`data-glass` is `wait` until the first picture is ready, then `ready`). GlassConfig sets what the stages and labels inside it do unless they say otherwise: the look of the lens, whether held glass follows the pointer, and the tempo of label changes.

- **Module:** `glass` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/glass-stage`, or `npx create-bodyshell add glass-stage` in a project made by create-bodyshell
- **Import:** `import { GlassConfig, GlassStage } from "@/components/ui/bodyshell/glass-stage"`

## Example

```tsx
<GlassStage className="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div className="absolute top-[10%] right-[8%] size-24 rounded-full bg-chart-2" />
    <div className="absolute right-0 bottom-[13%] left-0 h-6 bg-[repeating-linear-gradient(90deg,var(--foreground)_0_12px,transparent_12px_26px)]" />
  </Backdrop>
  <GlassActionButton labels={texts.action} onAction={simulate} />
</GlassStage>
```

From [`templates/react/src/pages/gallery/GlassGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/GlassGallery.tsx#L936), where it builds and runs; the names it uses without defining them come from that page.

## GlassConfig

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `preset` | `LensPreset` |  | The look of the stages' lens: clear (default), frosted or thick. |
| `lens` | `Partial<LensSettings>` |  | Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. |
| `pull` | `boolean` |  | Whether a held glass follows the pointer a little and swings back when let go (on by default). |
| `tempo` | `SwapTempo` |  | The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). |
| `children` | `ReactNode` | required |  |

## GlassStage

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `preset` | `LensPreset` |  | The look of glass the components do not set themselves: clear (default), frosted or thick. |
| `lens` | `Partial<LensSettings>` |  | Settings of the lens laid over the preset (bend, mag, disp, frost, tint, bevel). |
| `pull` | `boolean` |  | Whether a held glass follows the pointer a little and swings back when let go (on by default). |

It also takes the props of `ComponentProps<"div">` (from `react`).

## Types

The same file exports them.

### GlassConfigValue

What the glass inside a GlassConfig does unless it says otherwise.

| Field | Type | Description |
| --- | --- | --- |
| `preset?` | `LensPreset` | The look of the stages' lens: clear (default), frosted or thick. |
| `lens?` | `Partial<LensSettings>` | Settings of the lens laid over the preset, for the stages that do not choose a preset of their own. |
| `pull?` | `boolean` | Whether a held glass follows the pointer a little and swings back when let go (on by default). |
| `tempo?` | `SwapTempo` | The tempo of label changes (GlassSwap): default, or quick (250 ms instead of about 400). |
