# Glass slider

A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves.

## Installing

```bash
npx create-bodyshell add glass-slider                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-slider.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-slider.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 1124:

```tsx
<GlassStage class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border">
  <Backdrop>
    <div class="absolute top-8 left-[10%] size-14 rotate-12 rounded-xl bg-chart-4" />
  </Backdrop>
  <GlassSlider
    label={texts().sliders.brightness}
    value={brightness()}
    onValueChange={setBrightness}
    start={<MoonIcon aria-hidden="true" />}
    end={<SunIcon aria-hidden="true" />}
  />
  <GlassSlider label={texts().sliders.volume} defaultValue={60} color="var(--chart-2)" />
</GlassStage>
```
