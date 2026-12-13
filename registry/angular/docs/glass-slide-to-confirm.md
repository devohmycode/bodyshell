# Glass slide to confirm

Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done.

## Installing

```bash
npx create-bodyshell add glass-slide-to-confirm                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-slide-to-confirm.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-slide-to-confirm.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [glass-swap](glass-swap.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 1144:

```ts
<app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
  <div appGlassBackdrop>
    <div class="absolute top-[9%] right-[9%] size-14 rounded-full bg-chart-1"></div>
  </div>
  <app-glass-slide-to-confirm
    [label]="t().gallery.glassDemo.slide.label"
    [labels]="t().gallery.glassDemo.slide"
    [action]="simulate"
  />
</app-glass-stage>
```
