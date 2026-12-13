# Checkbox

A checkbox: Space or Enter ticks and unticks it, and so does a click.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/checkbox.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/checkbox.tsx`

## Example

From `src/pages/components.tsx`, line 159:

```tsx
<Checkbox checked={notes} onChange={setNotes} label={t('gallery.checkLabel')} focused={isFocused(2)} />
```
