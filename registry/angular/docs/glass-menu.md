# Glass menu

A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes.

## Installing

```bash
npx create-bodyshell add glass-menu                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-menu.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-menu.ts`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [icon](icon.md)
- the npm package `@angular/common` 22.3.2
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0

## Example

From `src/pages/gallery/glass-sections.ts`, line 691:

```ts
<app-glass-stage class="flex h-[370px] items-start justify-center rounded-lg border pt-11">
  <div appGlassBackdrop>
    <div class="absolute top-[30%] left-[8%] h-24 w-40 -rotate-6 rounded-2xl bg-chart-3"></div>
    <div class="absolute right-[8%] bottom-8 size-24 rounded-full bg-chart-5"></div>
  </div>
  <app-glass-menu [label]="t().gallery.glassDemo.menu.more" [items]="items()">
    <svg [appIcon]="icons.more"></svg>
  </app-glass-menu>
</app-glass-stage>
```
