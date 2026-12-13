# Progress bar

A progress bar, `████████░░░░░░░░  50%` (`########--------` in ASCII), with its value: ← → change it by a tenth, Enter or Space fills it little by little, or stops it.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/progress-bar.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/progress.cpp`
- `src/components/progress.hpp`
- `src/components/progress.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/components.cpp`, line 212:

```cpp
progress_->width = std::min(width, 40);
doc.add(progress_->Render(), kProgress);
```
