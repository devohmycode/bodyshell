# Icon

An icon of Lucide, drawn inside an `<svg>` that takes the colour of the text around it and the size its classes give it.

## Installing

```bash
npx create-bodyshell add icon                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/icon.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/icon.ts`
- the npm package `lucide` 1.87.0

## Example

From `src/pages/gallery/interface-sections.ts`, line 135:

```ts
<button appButton variant="outline">
  <svg [appIcon]="icons.download" data-icon="inline-start"></svg>
  {{ t().gallery.buttons.download }}
</button>
```
