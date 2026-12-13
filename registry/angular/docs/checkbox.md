# Checkbox

A checkbox whose check draws itself, with a state for "some of them", and its label beside it.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/checkbox.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/checkbox.ts`
- the npm package `cn` 0.5.2
- its rules in `src/components/ui/theme.css`:
  ```css
  /* The check that draws itself (checkbox.ts). */
  @theme {
    --animate-check: check 200ms ease-out both;
    @keyframes check {
      from {
        stroke-dashoffset: 1;
      }
      to {
        stroke-dashoffset: 0;
      }
    }
  }
  ```

## Example

From `src/pages/gallery/more-sections.ts`, line 273:

```ts
<app-checkbox
  class="font-medium"
  [checked]="all()"
  [indeterminate]="checked().length > 0 && !all()"
  (checkedChange)="setAll($event)"
>
  {{ t().gallery.choices.all }}
</app-checkbox>
```
