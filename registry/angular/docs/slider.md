# Slider

A value within a range: its name, the value beside it and a track that fills up to the thumb, in steps.

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/slider.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/slider.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 366:

```ts
<app-slider [(value)]="volume" [step]="5" [format]="t().gallery.choices.volumeValue">
  {{ t().gallery.choices.volume }}
</app-slider>
<app-slider
  [(value)]="spacing"
  [min]="1"
  [max]="2"
  [step]="0.1"
  [format]="t().gallery.choices.spacingValue"
>
  {{ t().gallery.choices.spacing }}
</app-slider>
```
