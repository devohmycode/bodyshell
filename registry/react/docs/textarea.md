# Textarea

A field for several lines of text, styled like the one-line field. It grows with what is written up to `max-h-48`, about nine lines, then scrolls; give it another `max-h-*` to change that height.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/textarea`, or `npx create-bodyshell add textarea` in a project made by create-bodyshell
- **Import:** `import { Textarea } from "@/components/ui/bodyshell/textarea"`

## Example

```tsx
<div className="grid gap-4 sm:col-span-2">
  <TextAreaField
    label={texts.notes}
    optional
    description={texts.notesHint}
    error={notes.length > 280 ? texts.notesTooLong : undefined}
    value={notes}
    onChange={(event) => setNotes(event.target.value)}
    placeholder={texts.notesPlaceholder}
    labels={fieldLabels}
  />
  <TextAreaField
    label={texts.archivedNotes}
    optional
    defaultValue={texts.archivedValue}
    disabled
    labels={fieldLabels}
  />
</div>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L213), where it builds and runs; the names it uses without defining them come from that page.

## Textarea

It takes the props of `React.ComponentProps<"textarea">` (from `react`).
