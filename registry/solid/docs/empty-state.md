# Empty state

What a list, a search or a page says while it has nothing to show: a sign, a title, a line and what to do next. After the Empty State of affectUI (MIT).

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/empty-state.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/empty-state.tsx`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 188:

```tsx
<Empty class="py-6">
  <EmptyIcon>
    <InboxIcon />
  </EmptyIcon>
  <EmptyTitle>{t().gallery.content.emptyTitle}</EmptyTitle>
  <EmptyDescription>{t().gallery.content.emptyText}</EmptyDescription>
  <EmptyActions>
    <Button size="sm">
      <PlusIcon data-icon="inline-start" aria-hidden="true" />
      {t().gallery.content.newProject}
    </Button>
  </EmptyActions>
</Empty>
```
