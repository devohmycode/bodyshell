# Glass stage

A stage for liquid glass: its content is what the glass lies over, and the glass components inside it draw on one canvas over a picture of it in WebGL2. The glass bends, magnifies and frosts it.

## Installing

```bash
npx create-bodyshell add glass-stage                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-stage.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-stage.ts`
- `src/components/ui/lib/glass/lens.ts`
- `src/components/ui/lib/glass/motion.ts`
- `src/components/ui/lib/glass/snapshot.ts`
- `src/components/ui/lib/glass/stage.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 1086:

```ts
<app-glass-stage class="flex h-[270px] items-center justify-center rounded-lg border">
  <div appGlassBackdrop>
    <div class="absolute top-[10%] right-[8%] size-24 rounded-full bg-chart-2"></div>
    <div
      class="absolute right-0 bottom-[13%] left-0 h-6 bg-[repeating-linear-gradient(90deg,var(--foreground)_0_12px,transparent_12px_26px)]"
    ></div>
  </div>
  <app-glass-action-button [labels]="t().gallery.glassDemo.action" [action]="simulate" />
</app-glass-stage>
```
