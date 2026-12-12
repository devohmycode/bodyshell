# Selectable list

A selectable list: ↑↓ (or k j), Home and End move the selection, Enter or Space chooses the row; a click selects the row under the pointer.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/list.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/select-list.tsx`

## Example

From `src/pages/components.tsx`, line 117:

```tsx
<SelectList
  items={ITEMS.map((key) => t(key))}
  selected={item}
  onChange={setItem}
  onSubmit={(i) => notify(t('gallery.opened', { item: t(ITEMS[i] ?? 'gallery.inbox') }))}
  focused={isFocused(1)}
  width={Math.min(30, textWidth)}
/>
```
