# Button

A button, shown as [ Label ]: Enter or Space presses it, and so does a click.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/button.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/button.tsx`

## Example

From `src/pages/appearance.tsx`, line 98:

```tsx
<Button label={t('appearance.restore')} onPress={restore} focused={isFocused(3)} />
```
