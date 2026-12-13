# Glass slide to confirm

Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done.

## Installing

```bash
npx create-bodyshell add glass-slide-to-confirm                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/glass-slide-to-confirm.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-slide-to-confirm.tsx`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [glass-swap](glass-swap.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/GlassSections.tsx`, line 1064:

```tsx
<GlassStage class="flex h-[270px] items-center justify-center rounded-lg border">
  <Backdrop>
    <div class="absolute top-[9%] right-[9%] size-14 rounded-full bg-chart-1" />
  </Backdrop>
  <GlassSlideToConfirm
    label={texts().slide.label}
    labels={texts().slide}
    onConfirm={simulate}
  />
</GlassStage>
```
