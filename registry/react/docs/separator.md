# Separator

A thin line between two parts of a screen, across or down (`orientation`).

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/separator`, or `npx create-bodyshell add separator` in a project made by create-bodyshell
- **Import:** `import { Separator } from "@/components/ui/bodyshell/separator"`

## Example

```tsx
<Separator />
<div className="flex h-5 items-center gap-3 text-sm">
  <span>{texts.stages.draft}</span>
  <Separator orientation="vertical" />
  <span>{texts.stages.review}</span>
  <Separator orientation="vertical" />
  <span>{texts.stages.published}</span>
</div>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L310), where it builds and runs; the names it uses without defining them come from that page.

## Separator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `SeparatorPrimitive.Props["orientation"]` | `"horizontal"` |  |

It also takes the props of `SeparatorPrimitive.Props` (from `@base-ui/react/separator`).
