# Text field

A one-line text field, on OpenTUI's own input.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/text-field.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/text-field.tsx`

## Example

From `src/pages/components.tsx`, line 145:

```tsx
<TextField
  value={name}
  onChange={setName}
  onSubmit={(value) => {
    if (value.trim()) notify(t('gallery.hello', { name: value.trim() }), 'success');
  }}
  placeholder={t('gallery.fieldPlaceholder')}
  focused={isFocused(1)}
  width={Math.min(32, textWidth)}
/>
```
