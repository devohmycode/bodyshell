# Checkbox

A checkbox: Space or Enter ticks and unticks it.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/checkbox.json   # in any ink ^8.0.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/checkbox.tsx`

## Example

From `src/pages/components.tsx`, line 162:

```tsx
<Checkbox checked={notes} onChange={setNotes} label={t('gallery.checkLabel')} focused={isFocused(2)} />
```
