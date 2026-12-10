# Spinner

Something is going on, for how long nobody knows: an indeterminate ring with a label for assistive technology, still where motion is reduced.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/spinner.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/progress_common.luau`
- `ui/ds/spinner.luau`
- 3 texts in `ui/locales/en.json`
- 3 texts in `ui/locales/fr.json`
- `ProgressRing = require("@self/spinner"),` in `ui/ds/components.luau`

## Example

From `ui/pages/feedback.luau`, line 102:

```lua
ProgressRing {},
ProgressRing { size = 24, tone = "neutral" },
ProgressRing { size = 32 }
```
