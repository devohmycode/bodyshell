# Separator

A thin line between two parts of a screen, across or down (`orientation`). On Kobalte's Separator.

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/separator.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/separator.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 319:

```tsx
<Separator />
<div class="flex h-5 items-center gap-3 text-sm">
  <span>{t().gallery.signs.draft}</span>
  <Separator orientation="vertical" />
  <span>{t().gallery.signs.pending}</span>
  <Separator orientation="vertical" />
  <span>{t().gallery.signs.published}</span>
</div>
```
