# Dropdown list

A dropdown list, `[ English  ▾ ]`: ← → choose the value before or after, Enter or Space opens the list under the box, where ↑ ↓ move, Enter chooses and Esc closes; it closes by itself when the focus leaves.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/select.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/select.cpp`
- `src/components/select.hpp`
- `src/components/select.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/appearance.cpp`, line 77:

```cpp
language_ = std::make_shared<components::Select>(shell.theme(), [this](int option) {
  shell_.change([option](Settings& s) { s.language = value_at(kLanguages, option); });
  language_->selected = index_of(kLanguages, shell_.settings().language);
});
```
