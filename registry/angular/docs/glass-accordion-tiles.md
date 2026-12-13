# Glass accordion tiles

An accordion of liquid glass tiles on a GlassStage: a block of tiles that part.

## Installing

```bash
npx create-bodyshell add glass-accordion-tiles                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-accordion-tiles.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-accordion-tiles.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [icon](icon.md)
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0

## Example

From `src/pages/gallery/glass-sections.ts`, line 1345:

```ts
<app-glass-stage class="flex h-[330px] items-center justify-center rounded-lg border">
  <div appGlassBackdrop>
    <div class="absolute top-6 left-[8%] size-24 rounded-full bg-chart-4"></div>
    <div class="absolute right-[6%] bottom-10 h-20 w-36 rotate-12 rounded-2xl bg-chart-5"></div>
  </div>
  <app-glass-accordion-tiles value="0">
    @for (item of t().gallery.glassDemo.tiles.items; track $index) {
      <div appGlassAccordionTile [value]="'' + $index" [title]="item.title">
        <p>{{ item.text }}</p>
      </div>
    }
  </app-glass-accordion-tiles>
</app-glass-stage>
```
