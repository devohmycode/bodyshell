# Glass dropdown menu

A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass.

## Installing

```bash
npx create-bodyshell add glass-dropdown-menu                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-dropdown-menu.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-dropdown-menu.ts`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [icon](icon.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 607:

```ts
<app-glass-stage class="flex h-[330px] items-center justify-center rounded-lg border">
  <div appGlassBackdrop>
    <div class="absolute top-6 right-[14%] size-20 rounded-full bg-chart-2"></div>
    <div class="absolute bottom-6 left-[12%] h-14 w-32 rounded-full bg-chart-7"></div>
  </div>
  <app-glass-dropdown-menu [label]="t().gallery.glassDemo.dropdown.options" [items]="items()">
    <app-glass-swap [text]="t().gallery.glassDemo.dropdown.options" />
    <svg [appIcon]="icons.chevron" class="text-muted-foreground"></svg>
  </app-glass-dropdown-menu>
</app-glass-stage>
```
