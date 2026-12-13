# Glass select

A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards.

## Installing

```bash
npx create-bodyshell add glass-select                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-select.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-select.ts`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [icon](icon.md)
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0

## Example

From `src/pages/gallery/glass-sections.ts`, line 575:

```ts
<app-glass-stage class="flex h-[330px] items-start justify-center rounded-lg border pt-11">
  <div appGlassBackdrop>
    <div class="absolute bottom-8 left-[10%] size-24 rounded-full bg-chart-5"></div>
    <div class="absolute top-[40%] right-[8%] h-16 w-36 rotate-12 rounded-2xl bg-chart-1"></div>
  </div>
  <app-glass-select
    [label]="t().gallery.glassDemo.select.label"
    [placeholder]="t().gallery.glassDemo.select.placeholder"
    [options]="options()"
  />
</app-glass-stage>
```
