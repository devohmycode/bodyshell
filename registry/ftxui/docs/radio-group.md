# Radio group

Radio buttons on one row, `( ) System   (•) Dark   ( ) Light`: ← → choose the option before or after, Enter and Space the next one, a click the option under it.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/radio-group.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/radio.cpp`
- `src/components/radio.hpp`
- `src/components/radio.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/appearance.cpp`, line 72:

```cpp
theme_ = std::make_shared<components::RadioRow>(shell.theme(), [this](int option) {
  shell_.change([option](Settings& s) { s.theme = value_at(kThemes, option); });
});
```
