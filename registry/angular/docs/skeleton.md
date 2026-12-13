# Skeleton

A grey shape where content will stand, pulsing while it loads. After the Skeleton of affectUI (MIT) and of shadcn/ui. A directive on a `<div>` that its classes size.

## Installing

```bash
npx create-bodyshell add skeleton                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/skeleton.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/skeleton.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/more-sections.ts`, line 186:

```ts
<div appSkeleton class="size-10 rounded-full"></div>
<div class="grid flex-1 gap-2">
  <div appSkeleton class="h-3.5 w-2/5"></div>
  <div appSkeleton class="h-3 w-4/5"></div>
</div>
```
