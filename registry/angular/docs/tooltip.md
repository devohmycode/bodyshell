# Tooltip

A short hint beside what the pointer or the focus is on.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/tooltip.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/lib/placement.ts`
- `src/components/ui/tooltip.ts`
- the npm package `@angular/cdk` 22.3.2
- the npm package `@angular/common` 22.3.2

## Example

From `src/pages/gallery/more-sections.ts`, line 306:

```ts
<button
  appButton
  variant="outline"
  size="sm"
  [appTooltip]="t().gallery.choices.hoverHint"
>
  {{ t().gallery.choices.hover }}
</button>
<button
  appButton
  variant="outline"
  size="icon-sm"
  [appTooltip]="newHint"
  placement="right"
  [aria-label]="t().gallery.choices.new"
>
  <svg [appIcon]="icons.plus"></svg>
</button>
<ng-template #newHint>
  {{ t().gallery.choices.new }}
  <kbd appKbd class="border-background/30 bg-background/15 text-background">
    {{ t().gallery.choices.newShortcut }}
  </kbd>
</ng-template>
```
