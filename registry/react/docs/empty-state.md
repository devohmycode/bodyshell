# Empty state

What a list, a search or a page says while it has nothing to show: a sign, a title, a line and what to do next. After the Empty State of affectUI (MIT).

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/empty-state`, or `npx create-bodyshell add empty-state` in a project made by create-bodyshell
- **Import:** `import { Empty, EmptyIcon, EmptyTitle, EmptyDescription, EmptyActions } from "@/components/ui/bodyshell/empty-state"`

## Example

```tsx
<Empty className="py-6">
  <EmptyIcon>
    <InboxIcon />
  </EmptyIcon>
  <EmptyTitle>No projects</EmptyTitle>
  <EmptyDescription>Create a project to keep your conversations in.</EmptyDescription>
  <EmptyActions>
    <Button size="sm">
      <PlusIcon data-icon="inline-start" />
      New project
    </Button>
  </EmptyActions>
</Empty>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L180), where it builds and runs; the names it uses without defining them come from that page.

## Empty

It takes the props of `React.ComponentProps<"div">`.

## EmptyIcon

It takes the props of `React.ComponentProps<"div">`.

## EmptyTitle

It takes the props of `React.ComponentProps<"h3">`.

## EmptyDescription

It takes the props of `React.ComponentProps<"p">`.

## EmptyActions

It takes the props of `React.ComponentProps<"div">`.
