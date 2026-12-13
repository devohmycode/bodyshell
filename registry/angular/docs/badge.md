# Badge

A small label in a pill for a status, a count or a tag: filled with the accent, quiet (neutral), outlined, bare until hovered, or tinted with the success, warning or danger colour.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/badge.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/badge.ts`
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/interface-sections.ts`, line 308:

```ts
<div appGalleryRow>
  <span appBadge>{{ t().gallery.signs.new }}</span>
  <span appBadge variant="secondary">{{ t().gallery.signs.draft }}</span>
  <span appBadge variant="outline">{{ t().gallery.signs.archived }}</span>
  <span appBadge variant="success">{{ t().gallery.signs.online }}</span>
  <span appBadge variant="warning">{{ t().gallery.signs.expiring }}</span>
  <span appBadge variant="destructive">{{ t().gallery.signs.error }}</span>
  <kbd appKbd class="px-1.5 text-xs max-sm:inline">{{ t().gallery.signs.shortcut }}</kbd>
  <app-spinner [labels]="t().ui.spinner" />
</div>
```
