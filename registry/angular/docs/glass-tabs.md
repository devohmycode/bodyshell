# Glass tabs

A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands.

## Installing

```bash
npx create-bodyshell add glass-tabs                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/glass-tabs.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/glass-tabs.ts`
- `src/components/ui/lib/glass/press.ts`
- the components it uses: [glass-stage](glass-stage.md)
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/glass-sections.ts`, line 324:

```ts
<app-glass-tabs
  [label]="t().gallery.glassDemo.tabs.label"
  [options]="options()"
  [value]="range()"
  (valueChange)="pick($event)"
/>
```
