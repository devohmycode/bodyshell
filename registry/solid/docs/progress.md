# Progress

How far something is: a bar, which runs from side to side while the end is unknown (`indeterminate`), and a ring for a small place.

## Installing

```bash
npx create-bodyshell add progress                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/progress.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/progress.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 383:

```tsx
<Progress value={share()} labels={t().ui.progress}>
  <div class="flex items-baseline justify-between">
    <ProgressLabel>{t().gallery.choices.download}</ProgressLabel>
    <ProgressValue />
  </div>
</Progress>
<Progress
  indeterminate
  aria-label={t().gallery.choices.preparing}
  labels={t().ui.progress}
/>
```
