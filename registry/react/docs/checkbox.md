# Checkbox

A checkbox whose check draws itself, with a state for "some of them". After the Checkbox of affectUI (MIT), on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/checkbox`, or `npx create-bodyshell add checkbox` in a project made by create-bodyshell
- **Import:** `import { Checkbox } from "@/components/ui/bodyshell/checkbox"`

## Example

```tsx
<label className="flex items-center gap-2 text-sm font-medium">
  <Checkbox
    checked={all}
    indeterminate={checked.length > 0 && !all}
    onCheckedChange={(next) => setChecked(next ? NOTIFICATIONS.map((entry) => entry.id) : [])}
  />
  All notifications
</label>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L218), where it builds and runs; the names it uses without defining them come from that page.

## Checkbox

It takes the props of `CheckboxPrimitive.Root.Props` (from `@base-ui/react/checkbox`).
