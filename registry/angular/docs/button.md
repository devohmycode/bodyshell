# Button

A button in six looks (filled, outlined, quiet, bare, danger, link) and four sizes, each with a square version for an icon alone. It sinks by a pixel when pressed, unless it opens a popup.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/button.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/button.ts`
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/interface-sections.ts`, line 100:

```ts
<div appGalleryRow>
  <button appButton>{{ t().gallery.buttons.save }}</button>
  <button appButton variant="outline">{{ t().gallery.buttons.cancel }}</button>
  <button appButton variant="secondary">{{ t().gallery.buttons.secondary }}</button>
  <button appButton variant="ghost">{{ t().gallery.buttons.ghost }}</button>
  <button appButton variant="destructive">{{ t().gallery.buttons.delete }}</button>
  <button appButton variant="link">{{ t().gallery.buttons.link }}</button>
</div>
```
