# Alert

A notice set apart in the page: an icon, a title, a description and room for an action in its corner.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/alert.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/alert.ts`
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/interface-sections.ts`, line 320:

```ts
<div appAlert>
  <svg [appIcon]="icons.info"></svg>
  <div appAlertTitle>{{ t().gallery.signs.keptTitle }}</div>
  <div appAlertDescription>{{ t().gallery.signs.keptText }}</div>
</div>
<div appAlert variant="success">
  <svg [appIcon]="icons.saved"></svg>
  <div appAlertTitle>{{ t().gallery.signs.savedTitle }}</div>
  <div appAlertDescription>{{ t().gallery.signs.savedText }}</div>
</div>
<div appAlert variant="warning">
  <svg [appIcon]="icons.warning"></svg>
  <div appAlertTitle>{{ t().gallery.signs.spaceTitle }}</div>
  <div appAlertDescription>{{ t().gallery.signs.spaceText }}</div>
</div>
<div appAlert variant="destructive">
  <svg [appIcon]="icons.failed"></svg>
  <div appAlertTitle>{{ t().gallery.signs.failedTitle }}</div>
  <div appAlertDescription>{{ t().gallery.signs.failedText }}</div>
</div>
```
