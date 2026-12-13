# Separator

A thin line between two parts of a screen, across or down (`orientation`). A directive on an `<hr>` or a `<div>`, which a screen reader hears as a separator.

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/separator.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/separator.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/interface-sections.ts`, line 342:

```ts
<hr appSeparator />
<div class="flex h-5 items-center gap-3 text-sm">
  <span>{{ t().gallery.signs.draft }}</span>
  <div appSeparator orientation="vertical"></div>
  <span>{{ t().gallery.signs.online }}</span>
  <div appSeparator orientation="vertical"></div>
  <span>{{ t().gallery.signs.archived }}</span>
</div>
```
