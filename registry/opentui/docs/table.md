# Table

A table: a header, a rule, then rows; ↑↓ (or k j), Home and End move the selected row, Enter or Space chooses it; a click selects the row under the pointer.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/table.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/table.tsx`

## Example

From `src/pages/components.tsx`, line 129:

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
