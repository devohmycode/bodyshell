# Text field

A one-line text field. With the focus it takes every printable key (so q and the digits type, they do not quit or change page); ← → Home End move the cursor, Backspace and Delete erase, Enter submits.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/text-field.json   # in any ink ^8.0.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/text-editing.ts`
- `src/components/text-field.tsx`

## Example

From `src/pages/components.tsx`, line 150:

```tsx
<TextField
  value={name}
  onChange={setName}
  onSubmit={(value) => value.trim() && notify(t('gallery.hello', { name: value.trim() }), 'success')}
  placeholder={t('gallery.fieldPlaceholder')}
  focused={isFocused(1)}
  width={Math.min(32, textWidth)}
/>
```
