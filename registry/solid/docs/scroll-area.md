# Scroll area

A region that scrolls under thin bars of the theme, reached by the Tab key and scrolled by the arrows as by the wheel; name it with `aria-label`.

## Installing

```bash
npx create-bodyshell add scroll-area                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/scroll-area.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/scroll-area.tsx`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 435:

```tsx
<ScrollArea
  class="h-32 rounded-lg border"
  viewportClass="p-3"
  aria-label={t().gallery.choices.scrollArea}
>
  <ul class="grid gap-2 text-sm">
    <For each={Object.values(t().gallery.choices.changes)}>
      {(change) => <li>{change}</li>}
    </For>
  </ul>
</ScrollArea>
```
