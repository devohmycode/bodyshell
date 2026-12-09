# Kbd

A key of the keyboard, as a list's foot or a line names it; hidden on a small screen, which has no keyboard to speak of. And the sign that stands for a name where there is no mark for it: its initial, in a small box.

- **Module:** `core` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/kbd`, or `npx create-bodyshell add kbd` in a project made by create-bodyshell
- **Import:** `import { Kbd, Glyph } from "@/components/ui/bodyshell/kbd"`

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

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L276), where it builds and runs; the names it uses without defining them come from that page.

## Kbd

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | required |  |
| `className` | `string` |  |  |

## Glyph

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | required |  |
| `dim` | `boolean` | `false` |  |
