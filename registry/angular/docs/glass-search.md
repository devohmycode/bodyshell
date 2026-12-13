# Glass search

A search field of liquid glass on a GlassStage.

## Installing

```bash
npx create-bodyshell add glass-search                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-search.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-search.ts`
- `src/components/ui/lib/glass/popup.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [icon](icon.md)
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0

## Example

From `src/pages/gallery/glass-sections.ts`, line 732:

```ts
<app-glass-stage class="flex h-[330px] items-start justify-center rounded-lg border pt-11">
  <div appGlassBackdrop>
    <div class="absolute bottom-10 left-[16%] size-20 rounded-full bg-chart-1"></div>
    <div class="absolute right-[12%] bottom-6 h-24 w-36 rotate-6 rounded-3xl bg-chart-2"></div>
  </div>
  <app-glass-search
    [layers]="layers()"
    [label]="t().gallery.glassDemo.search.label"
    [placeholder]="placeholder()"
    [resultsLabel]="t().gallery.glassDemo.search.results"
    [emptyText]="t().gallery.glassDemo.search.none"
    (run)="opened.set($event.item.label)"
  />
</app-glass-stage>
```
