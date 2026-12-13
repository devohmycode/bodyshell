# Table

Rows and columns under a header that stays in sight while the rows scroll. A column's header sorts by it, and a row is chosen with the pointer or the arrow keys.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/table.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/table.ts`
- the components it uses: [icon](icon.md)
- the npm package `@angular/cdk` 22.3.2
- the npm package `@angular/common` 22.3.2
- the npm package `cn` 0.5.2
- the npm package `lucide` 1.87.0

## Example

From `src/pages/gallery/data-sections.ts`, line 111:

```ts
<app-table
  [(sort)]="sort"
  [(selected)]="row"
  [aria-label]="t().gallery.lists.tableName"
  class="h-60"
>
  <thead>
    <tr>
      <th appTableHead="name">{{ t().gallery.lists.name }}</th>
      <th appTableHead="kind">{{ t().gallery.lists.kind }}</th>
      <th appTableHead="size" class="text-right">{{ t().gallery.lists.size }}</th>
      <th appTableHead="days">{{ t().gallery.lists.changed }}</th>
    </tr>
  </thead>
  <tbody>
    @for (file of rows(); track file.name) {
      <tr [appTableRow]="file.name">
        <td appTableCell class="font-medium">{{ file.name }}</td>
        <td appTableCell>{{ t().gallery.lists.kinds[file.kind] }}</td>
        <td appTableCell class="text-right">{{ t().gallery.lists.kilobytes(file.size) }}</td>
        <td appTableCell>{{ t().gallery.lists.daysAgo(file.days) }}</td>
      </tr>
    }
  </tbody>
</app-table>
```
