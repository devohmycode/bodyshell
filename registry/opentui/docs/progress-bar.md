# Progress bar

A progress bar: a track of a width, filled in proportion to a value from 0 to 1, with the percentage after it.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/progress-bar.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/progress-bar.tsx`

## Example

From `src/pages/components.tsx`, line 168:

```tsx
<ProgressBar value={progress} width={Math.min(40, textWidth)} focused={isFocused(1)} />
```
