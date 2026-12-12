# Radio group

Radio buttons in a row, for a setting: ← → (or h l) choose the previous or next value, Enter or Space the next one; a click chooses the value under the pointer.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/radio-group.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/choice.tsx`

## Example

From `src/pages/appearance.tsx`, line 58:

```tsx
<Choice options={themes} value={settings.theme} onChange={(theme) => update({ theme })} focused={isFocused(0)} />
```
