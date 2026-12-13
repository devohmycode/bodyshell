# Checkbox

A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII): Enter or Space ticks and unticks it, and so does a click. It is FTXUI's Checkbox, drawn in the theme.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/checkbox.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/checkbox.cpp`
- `src/components/checkbox.hpp`
- `src/components/checkbox.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/components.cpp`, line 182:

```cpp
check_->label = tr("gallery.checkbox.label");
doc.add(check_->Render(), kCheck);
```
