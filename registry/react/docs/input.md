# Input

A one-line text field: outlined, ringed while it has the focus, and edged in red when `aria-invalid` says its value is wrong.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/input`, or `npx create-bodyshell add input` in a project made by create-bodyshell
- **Import:** `import { Input } from "@/components/ui/bodyshell/input"`

## Example

```tsx
<div className="grid gap-1.5">
  <Label htmlFor="sample-search">{texts.search}</Label>
  <Input id="sample-search" type="search" placeholder={texts.searchPlaceholder} />
</div>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L191), where it builds and runs; the names it uses without defining them come from that page.

## Input

It takes the props of `React.ComponentProps<"input">` (from `react`).
