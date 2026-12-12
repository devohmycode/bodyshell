# Table

A table: a header, a rule, then rows; ↑↓ (or k j), Home and End move the selected row, Enter or Space chooses it.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/table.json   # in any ink ^8.0.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/table.tsx`

## Example

From `src/pages/components.tsx`, line 134:

```tsx
<Table
  columns={columns}
  rows={rows}
  selected={row}
  onChange={setRow}
  onSubmit={(i) => notify(t('gallery.opened', { item: FILES[i]?.name ?? '' }))}
  focused={isFocused(2)}
/>
```
