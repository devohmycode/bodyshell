# Textarea

A field for several lines of text, styled like the one-line field. It grows with what is written up to `max-h-48`, about nine lines, then scrolls; give it another `max-h-*` to change that height.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/textarea`, or `npx create-bodyshell add textarea` in a project made by create-bodyshell
- **Import:** `import { Textarea } from "@/components/ui/bodyshell/textarea"`

## Example

```tsx
<div className="grid gap-4 sm:col-span-2">
  <TextAreaField
    label="Notes"
    optional
    description="Shown to everyone on the project."
    error={notes.length > 280 ? "Keep the notes under 280 characters." : undefined}
    value={notes}
    onChange={(event) => setNotes(event.target.value)}
    placeholder="A few lines: it grows to about nine, then scrolls"
    labels={fieldLabels}
  />
  <TextAreaField
    label="Archived notes"
    optional
    defaultValue="Moved to the 2026 archive."
    disabled
    labels={fieldLabels}
  />
</div>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L212), where it builds and runs; the names it uses without defining them come from that page.

## Textarea

It takes the props of `React.ComponentProps<"textarea">` (from `react`).
