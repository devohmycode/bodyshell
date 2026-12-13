# Glass slider

A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves.

## Installing

```bash
npx create-bodyshell add glass-slider                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-slider.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-slider.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 1220:

```ts
<app-glass-stage
  class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border"
>
  <div appGlassBackdrop>
    <div class="absolute top-8 left-[10%] size-14 rotate-12 rounded-xl bg-chart-4"></div>
  </div>
  <app-glass-slider [label]="t().gallery.glassDemo.sliders.brightness" [(value)]="brightness">
    <svg start [appIcon]="icons.moon"></svg>
    <svg end [appIcon]="icons.sun"></svg>
  </app-glass-slider>
  <app-glass-slider
    color="var(--chart-2)"
    [label]="t().gallery.glassDemo.sliders.volume"
    [value]="60"
  />
</app-glass-stage>
```
