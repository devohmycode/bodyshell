# Switch

A switch for a setting that applies at once, with its label before it.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/switch.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/switch.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 296:

```ts
<app-switch class="justify-between" [(checked)]="sounds">
  {{ t().gallery.choices.sounds }}
</app-switch>
```
