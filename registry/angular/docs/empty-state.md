# Empty state

What a list, a search or a page says while it has nothing to show: a sign, a title, a line and what to do next. After the Empty State of affectUI (MIT).

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/empty-state.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/empty-state.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 206:

```ts
<div appEmpty class="py-6">
  <div appEmptyIcon>
    <svg [appIcon]="icons.inbox"></svg>
  </div>
  <h3 appEmptyTitle>{{ t().gallery.content.emptyTitle }}</h3>
  <p appEmptyDescription>{{ t().gallery.content.emptyText }}</p>
  <div appEmptyActions>
    <button appButton size="sm">
      <svg [appIcon]="icons.plus" data-icon="inline-start"></svg>
      {{ t().gallery.content.newProject }}
    </button>
  </div>
</div>
```
