# Button

A button, `[ Restore the defaults ]`, in the focus style while it has the focus: Enter or Space presses it, and so does a click. It is FTXUI's Button, drawn in the theme.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/button.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/button.cpp`
- `src/components/button.hpp`
- `src/components/button.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/appearance.cpp`, line 86:

```cpp
restore_ = std::make_shared<components::Button>(shell.theme(), [this] { restore(); });
```
