# Selectable list

A selectable list: ↑↓ (or k j), Home and End move the selection, Enter or Space chooses the row.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/list.json   # in any ink ^8.0.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/select-list.tsx`

## Example

From `src/pages/components.tsx`, line 122:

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
