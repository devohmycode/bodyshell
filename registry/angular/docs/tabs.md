# Tabs

Tabs over panels, with a marker that slides to the chosen one: a line under it, or a fill behind it.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/tabs.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/tabs.ts`
- the npm package `@angular/cdk` 22.3.2
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 386:

```ts
<div appTabs value="summary">
  <div appTabsList [aria-label]="t().gallery.choices.projectViews">
    <button appTabsTab="summary">{{ t().gallery.choices.summary }}</button>
    <button appTabsTab="activity">{{ t().gallery.choices.activity }}</button>
    <button appTabsTab="files">{{ t().gallery.choices.files }}</button>
    <button appTabsTab="archive" disabled>{{ t().gallery.choices.archive }}</button>
  </div>
  <div appTabsPanel="summary" class="text-sm text-muted-foreground">
    {{ t().gallery.choices.summaryText }}
  </div>
  <div appTabsPanel="activity" class="text-sm text-muted-foreground">
    {{ t().gallery.choices.activityText }}
  </div>
  <div appTabsPanel="files" class="text-sm text-muted-foreground">
    {{ t().gallery.choices.filesText }}
  </div>
</div>
```
