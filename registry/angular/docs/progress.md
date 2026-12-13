# Progress

How far something is: a bar, which runs from side to side while the end is unknown (`indeterminate`), and a ring for a small place. After the progress marks of affectUI and beUI (MIT).

## Installing

```bash
npx create-bodyshell add progress                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/progress.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/progress.ts`
- the npm package `cn` 0.5.2
- 1 text in `src/i18n/en.ts`
- 1 text in `src/i18n/fr.ts`
- its rules in `src/components/ui/theme.css`:
  ```css
  /* The bar that runs while the end is unknown (progress.ts). */
  @theme {
    --animate-indeterminate: indeterminate 1.4s ease-in-out infinite;
    @keyframes indeterminate {
      from {
        transform: translateX(-100%);
      }
      to {
        transform: translateX(250%);
      }
    }
  }
  ```

## Example

From `src/pages/gallery/more-sections.ts`, line 415:

```ts
<app-progress [value]="share()" [labels]="t().ui.progress">
  <div class="flex items-baseline justify-between">
    <span appProgressLabel>{{ t().gallery.choices.download }}</span>
    <app-progress-value />
  </div>
</app-progress>
<app-progress
  indeterminate
  [aria-label]="t().gallery.choices.preparing"
  [labels]="t().ui.progress"
/>
```
