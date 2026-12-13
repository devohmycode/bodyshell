# Glass accordion

An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room.

## Installing

```bash
npx create-bodyshell add glass-accordion                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-accordion.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-accordion.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md), [icon](icon.md)
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0

## Example

From `src/pages/gallery/glass-sections.ts`, line 1320:

```ts
<app-glass-stage class="flex h-[370px] items-center justify-center rounded-lg border">
  <div appGlassBackdrop>
    <div class="absolute top-8 right-[20%] size-24 rounded-full bg-chart-7"></div>
    <div class="absolute bottom-6 left-[30%] h-16 w-44 rounded-full bg-chart-2"></div>
  </div>
  <app-glass-accordion
    [label]="t().gallery.glassDemo.accordion.label"
    [labels]="t().gallery.glassDemo.accordion"
  >
    @for (step of t().gallery.glassDemo.accordion.steps; track $index) {
      <li appGlassAccordionItem [value]="'' + $index" [label]="step.title">
        <svg icon [appIcon]="icons.step" stroke-width="1.5"></svg>
        <p>
          <b>{{ step.title }}.</b> {{ step.text }}
        </p>
      </li>
    }
  </app-glass-accordion>
</app-glass-stage>
```
