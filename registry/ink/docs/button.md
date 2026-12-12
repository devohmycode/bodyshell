# Button

A button, shown as [ Label ]: Enter or Space presses it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/button.json   # in any ink ^8.0.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/button.tsx`

## Example

From `src/pages/appearance.tsx`, line 100:

```tsx
<Button label={t('appearance.restore')} onPress={restore} focused={isFocused(3)} />
```
