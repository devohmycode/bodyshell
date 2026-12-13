# Table

Rows and columns under a header that stays in sight while the rows scroll. A click on a column's header sorts the rows by it, a second click the other way.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/table.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/table.tsx`
- the npm package `cn` 0.5.2
- the npm package `lucide-solid` 1.87.0

## Example

From `src/pages/gallery/CollectionSections.tsx`, line 127:

```tsx
<Table
  label={t().gallery.collections.files}
  class="max-h-56"
  rows={FILES}
  rowKey="id"
  defaultSort={{ key: "name", direction: "ascending" }}
  defaultSelected={chosen()}
  onSelect={setChosen}
  columns={[
    { key: "name", label: t().gallery.collections.name, sortable: true },
    {
      key: "kind",
      label: t().gallery.collections.kind,
      sortable: true,
      sortValue: (file) => t().gallery.collections.kinds[file.kind],
      cell: (file) => t().gallery.collections.kinds[file.kind],
    },
    { key: "owner", label: t().gallery.collections.owner, sortable: true },
    {
      key: "bytes",
      label: t().gallery.collections.size,
      align: "end",
      sortable: true,
      sortValue: (file) => file.bytes,
      cell: (file) => size(file.bytes),
    },
  ]}
  labels={t().ui.table}
/>
<p role="status" class="text-xs text-muted-foreground">
  {t().gallery.collections.selected(FILES.find((file) => file.id === chosen())?.name ?? "")}
</p>
```
