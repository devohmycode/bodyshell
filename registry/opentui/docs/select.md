# Dropdown list

A drop-down value for a setting with a few choices, shown as [ English ▾ ]: ← → (or h l) step through the values, Enter, Space or a click go to the next one.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/select.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/select.tsx`
- the components it uses: [radio-group](radio-group.md)

## Example

From `src/pages/appearance.tsx`, line 65:

```tsx
<Select
  options={languages}
  value={settings.language}
  onChange={(language) => update({ language })}
  focused={isFocused(1)}
  width={Math.max(8, Math.min(20, valueWidth - 6))}
/>
```
