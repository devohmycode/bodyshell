# Scroll area

A region that scrolls under thin bars of the theme, reached by the Tab key and scrolled by the arrows as by the wheel; name it with `aria-label`.

## Installing

```bash
npx create-bodyshell add scroll-area                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/scroll-area.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/scroll-area.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 472:

```ts
<app-scroll-area
  class="h-32 rounded-lg border"
  viewportClass="p-3"
  [aria-label]="t().gallery.choices.scrollArea"
>
  <ul class="grid gap-2 text-sm">
    @for (change of changes(); track change) {
      <li>{{ change }}</li>
    }
  </ul>
</app-scroll-area>
```
