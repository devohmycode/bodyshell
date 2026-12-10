# Label

The name of a field, on one line with an icon or a control when it holds one, dimmed when its field or group is disabled.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/label`, or `npx create-bodyshell add label` in a project made by create-bodyshell
- **Import:** `import { Label } from "@/components/ui/bodyshell/label"`

## Example

```tsx
<div className="grid gap-1.5">
  <Label htmlFor="sample-search">{texts.search}</Label>
  <Input id="sample-search" type="search" placeholder={texts.searchPlaceholder} />
</div>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L191), where it builds and runs; the names it uses without defining them come from that page.

## Label

It takes the props of `React.ComponentProps<"label">` (from `react`).
