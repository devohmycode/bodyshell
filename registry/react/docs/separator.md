# Separator

A thin line between two parts of a screen, across or down (`orientation`).

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/separator`, or `npx create-bodyshell add separator` in a project made by create-bodyshell
- **Import:** `import { Separator } from "@/components/ui/bodyshell/separator"`

## Example

```tsx
<Separator />
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L295), where it builds and runs; the names it uses without defining them come from that page.

## Separator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `SeparatorPrimitive.Props["orientation"]` | `"horizontal"` |  |

It also takes the props of `SeparatorPrimitive.Props` (from `@base-ui/react/separator`).
