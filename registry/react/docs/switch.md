# Switch

A switch for a setting that applies at once. After the Switch of affectUI (MIT), on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/switch`, or `npx create-bodyshell add switch` in a project made by create-bodyshell
- **Import:** `import { Switch } from "@/components/ui/bodyshell/switch"`

## Example

```tsx
<label className="flex items-center justify-between gap-3 text-sm">
  Interface sounds
  <Switch checked={sounds} onCheckedChange={setSounds} />
</label>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L246), where it builds and runs; the names it uses without defining them come from that page.

## Switch

It takes the props of `SwitchPrimitive.Root.Props` (from `@base-ui/react/switch`).
