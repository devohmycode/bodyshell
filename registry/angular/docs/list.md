# List

A list of items to choose from: one, or several with `multiple`, the chosen ones in the theme's accent.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/list.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/list.ts`
- the npm package `@angular/cdk` 22.3.2
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/data-sections.ts`, line 79:

```ts
<div
  appList
  [(value)]="chosen"
  (open)="opened.set($event)"
  [aria-label]="t().gallery.lists.files"
  class="h-56"
>
  @for (file of files.slice(0, 7); track file.name) {
    <div [appListItem]="file.name" [disabled]="file.locked === true">
      <svg [appIcon]="icons[file.kind]"></svg>
      <span class="truncate">{{ file.name }}</span>
      <span appListItemMeta>{{ t().gallery.lists.kilobytes(file.size) }}</span>
    </div>
  }
</div>
```
