# Textarea

A field for several lines of text, styled like the one-line field. It grows with what is written up to `max-h-48`, about nine lines, then scrolls; give it another `max-h-*` to change that height.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (solid)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/solid/textarea.json   # in any solid-js 1.9.20 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/textarea.tsx`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/InterfaceSections.tsx`, line 214:

```tsx
<div class="grid gap-1.5 sm:col-span-2">
  <TextField
    multiline
    label={t().gallery.fields.notes}
    optional
    description={t().gallery.fields.notesHint}
    error={notes().length > 280 ? t().gallery.fields.notesTooLong : undefined}
    value={notes()}
    onChange={setNotes}
    placeholder={t().gallery.fields.notesPlaceholder}
    labels={t().ui.field}
  />
  <TextField
    multiline
    label={t().gallery.fields.archivedNotes}
    optional
    value={t().gallery.fields.archivedNotesValue}
    disabled
    labels={t().ui.field}
  />
</div>
```
