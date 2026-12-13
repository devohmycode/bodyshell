# Skeleton

A grey shape where content will stand, pulsing while it loads. After the Skeleton of affectUI (MIT) and of shadcn/ui.

## Installing

```bash
npx create-bodyshell add skeleton                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/skeleton.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/skeleton.tsx`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/MoreSections.tsx`, line 177:

```tsx
<Skeleton class="size-10 rounded-full" />
<div class="grid flex-1 gap-2">
  <Skeleton class="h-3.5 w-2/5" />
  <Skeleton class="h-3 w-4/5" />
</div>
```
