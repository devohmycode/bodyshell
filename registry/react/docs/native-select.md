# Native select

The system's own select, styled like the fields: a box with a chevron, as wide as its longest option, in two sizes, and a `ghost` look with no border until hovered. Its options can be grouped.

- **Module:** `core` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/native-select`, or `npx create-bodyshell add native-select` in a project made by create-bodyshell
- **Import:** `import { NativeSelect, NativeSelectOption, NativeSelectOptGroup } from "@/components/ui/bodyshell/native-select"`

## Example

```tsx
<div className="grid gap-1.5">
  <Label htmlFor="sample-language">Language</Label>
  <NativeSelect
    id="sample-language"
    value={language}
    onChange={(event) => setLanguage(event.target.value)}
  >
    <NativeSelectOption value="en">English</NativeSelectOption>
    <NativeSelectOption value="fr">Français</NativeSelectOption>
    <NativeSelectOption value="de">Deutsch</NativeSelectOption>
  </NativeSelect>
</div>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L191), where it builds and runs; the names it uses without defining them come from that page.

## NativeSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"sm" \| "default"` | `"default"` |  |
| `variant` | `"default" \| "ghost"` | `"default"` | `ghost`: no border nor background until hovered, for a row of choices inside a box. |

It also takes the props of `Omit<React.ComponentProps<"select">, "size">` (from `react`).

## NativeSelectOption

It takes the props of `React.ComponentProps<"option">` (from `react`).

## NativeSelectOptGroup

It takes the props of `React.ComponentProps<"optgroup">` (from `react`).
