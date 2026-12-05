# Skeleton

A grey shape where content will stand, pulsing while it loads. After the Skeleton of affectUI (MIT) and of shadcn/ui.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/skeleton`, or `npx create-bodyshell add skeleton` in a project made by create-bodyshell
- **Import:** `import { Skeleton } from "@/components/ui/bodyshell/skeleton"`

## Example

```tsx
<Skeleton className="size-10 rounded-full" />
<div className="grid flex-1 gap-2">
  <Skeleton className="h-3.5 w-2/5" />
  <Skeleton className="h-3 w-4/5" />
</div>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L157), where it builds and runs; the names it uses without defining them come from that page.

## Skeleton

It takes the props of `React.ComponentProps<"div">`.
