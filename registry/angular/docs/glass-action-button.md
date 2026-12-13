# Glass action button

A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done.

## Installing

```bash
npx create-bodyshell add glass-action-button                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-action-button.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-action-button.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [glass-swap](glass-swap.md)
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
