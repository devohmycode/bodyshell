# Textarea

A field for several lines of text, styled like the one-line field. It grows with what is written up to about nine lines (`max-h-48`), then scrolls; a `class` with another `max-h-*` moves that limit.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/textarea.json   # in any @angular/core ^22.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/ui/textarea.ts`
- the npm package `cn` 0.5.2

## Example

From `src/pages/gallery/interface-sections.ts`, line 215:

```ts
<div class="grid gap-4 sm:col-span-2">
  <app-text-field
    multiline
    [label]="t().gallery.fields.notes"
    optional
    [description]="t().gallery.fields.notesHint"
    [error]="notes().length > 280 ? t().gallery.fields.notesTooLong : undefined"
    [(value)]="notes"
    [placeholder]="t().gallery.fields.notesPlaceholder"
    [labels]="t().ui.field"
  />
  <app-text-field
    multiline
    [label]="t().gallery.fields.archivedNotes"
    optional
    [value]="t().gallery.fields.archivedNotesValue"
    disabled
    [labels]="t().ui.field"
  />
</div>
```
