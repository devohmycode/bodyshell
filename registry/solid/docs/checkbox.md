# Checkbox

A checkbox whose check draws itself, with a state for "some of them", and its label beside it. After the Checkbox of affectUI (MIT), on Kobalte's Checkbox: Space ticks it, a click on its label too.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/checkbox.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/checkbox.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 229:

```tsx
<Checkbox
  class="font-medium"
  checked={all()}
  indeterminate={checked().length > 0 && !all()}
  onChange={(next: boolean) => setChecked(next ? [...NOTIFICATIONS] : [])}
>
  {t().gallery.choices.all}
</Checkbox>
```
