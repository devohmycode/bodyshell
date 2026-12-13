# Button

A button in six looks (filled, outlined, quiet, bare, danger, link) and four sizes, each with a square version for an icon alone. It sinks by a pixel when pressed, unless it opens a popup.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/button.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/button.tsx`
- the npm package `@kobalte/core` 0.13.15
- the npm package `class-variance-authority` 0.7.1
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 100:

```tsx
<Row>
  <Button>{t().gallery.buttons.save}</Button>
  <Button variant="outline">{t().gallery.buttons.cancel}</Button>
  <Button variant="secondary">{t().gallery.buttons.secondary}</Button>
  <Button variant="ghost">{t().gallery.buttons.ghost}</Button>
  <Button variant="destructive">{t().gallery.buttons.delete}</Button>
  <Button variant="link">{t().gallery.buttons.link}</Button>
</Row>
```
