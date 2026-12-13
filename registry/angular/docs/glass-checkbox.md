# Glass checkbox

A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round.

## Installing

```bash
npx create-bodyshell add glass-checkbox                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-checkbox.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-checkbox.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 1191:

```ts
<app-glass-stage
  class="flex h-[270px] flex-col items-center justify-center gap-4.5 rounded-lg border"
>
  <div appGlassBackdrop>
    <div class="absolute top-6 right-[14%] h-12 w-24 rounded-full bg-chart-5"></div>
  </div>
  <app-glass-checkbox
    class="w-55"
    [checked]="true"
    [label]="t().gallery.glassDemo.checkboxes.remember"
  />
  <app-glass-checkbox
    class="w-55"
    shape="circle"
    [label]="t().gallery.glassDemo.checkboxes.circle"
  />
  <app-glass-checkbox
    class="w-55"
    color="var(--chart-5)"
    [checked]="true"
    [label]="t().gallery.glassDemo.checkboxes.copy"
  />
</app-glass-stage>
```
