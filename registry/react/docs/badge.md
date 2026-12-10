# Badge

A small label in a pill for a status, a count or a tag: filled, quiet, outlined, bare until hovered, in the success, warning or danger colour, or as a link. Its `render` property makes it another element, such as a link.

- **Module:** `core` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/badge`, or `npx create-bodyshell add badge` in a project made by create-bodyshell
- **Import:** `import { Badge } from "@/components/ui/bodyshell/badge"`

## Example

```tsx
<Row>
  <Badge>{texts.badges.new}</Badge>
  <Badge variant="secondary">{texts.badges.draft}</Badge>
  <Badge variant="outline">{texts.badges.archived}</Badge>
  <Badge variant="success">{texts.badges.published}</Badge>
  <Badge variant="warning">{texts.badges.pending}</Badge>
  <Badge variant="destructive">{texts.badges.error}</Badge>
  <Kbd className="px-1.5 text-xs max-sm:inline">Ctrl+B</Kbd>
  <Spinner labels={spinnerLabels} />
</Row>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L270), where it builds and runs; the names it uses without defining them come from that page.

## Badge

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"default" \| "secondary" \| "destructive" \| "success" \| "warning" \| "outline" \| "ghost" \| "…` | `"default"` |  |

It also takes the props of `useRender.ComponentProps<"span">` (from `@base-ui/react/use-render`).
