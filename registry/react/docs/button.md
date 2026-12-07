# Button

A button in six looks (filled, outlined, quiet, bare, danger, link) and four sizes, each with a square version for an icon alone. It sinks by a pixel when pressed, unless it opens a popup.

- **Module:** `core` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/button`, or `npx create-bodyshell add button` in a project made by create-bodyshell
- **Import:** `import { Button } from "@/components/ui/bodyshell/button"`

## Example

```tsx
<Row>
  <Button>Save</Button>
  <Button variant="outline">Cancel</Button>
  <Button variant="secondary">Secondary</Button>
  <Button variant="ghost">Ghost</Button>
  <Button variant="destructive">Delete</Button>
  <Button variant="link">Link</Button>
</Row>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L125), where it builds and runs; the names it uses without defining them come from that page.

## Button

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"default" \| "outline" \| "secondary" \| "ghost" \| "destructive" \| "link"` | `"default"` |  |
| `size` | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |  |

It also takes the props of `ButtonPrimitive.Props` (from `@base-ui/react/button`).
