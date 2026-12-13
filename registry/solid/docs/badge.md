# Badge

A small label in a pill for a status, a count or a tag: filled, quiet, outlined, bare until hovered, or in the success, warning or danger colour.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/badge.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/badge.tsx`
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 285:

```tsx
<Row>
  <Badge>{t().gallery.signs.new}</Badge>
  <Badge variant="secondary">{t().gallery.signs.draft}</Badge>
  <Badge variant="outline">{t().gallery.signs.archived}</Badge>
  <Badge variant="success">{t().gallery.signs.published}</Badge>
  <Badge variant="warning">{t().gallery.signs.pending}</Badge>
  <Badge variant="destructive">{t().gallery.signs.error}</Badge>
  <Kbd class="px-1.5 text-xs max-sm:inline">{t().gallery.signs.shortcut}</Kbd>
  <Spinner labels={t().ui.spinner} />
</Row>
```
