# Glass toast

Toasts of liquid glass on a GlassStage: news that arrives on the stage.

## Installing

```bash
npx create-bodyshell add glass-toast                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-toast.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-toast.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 792:

```ts
<app-glass-stage class="flex h-[430px] items-end justify-center rounded-lg border pb-7">
  <div appGlassBackdrop>
    <div class="absolute top-[20%] left-[8%] size-28 rounded-full bg-chart-3"></div>
    <div class="absolute right-[6%] bottom-[30%] h-20 w-40 -rotate-12 rounded-2xl bg-chart-4"></div>
  </div>
  <button appGlassButton class="h-12 px-[22px] text-[15px] [&_svg]:size-4" [cover]="0.6" (click)="notify(toaster)">
    <svg [appIcon]="icons.bell"></svg>
    {{ t().gallery.glassDemo.toast.notify }}
  </button>
  <app-glass-toaster #toaster [label]="t().gallery.glassDemo.toast.region" [labels]="t().gallery.glassDemo.toast" />
</app-glass-stage>
```
