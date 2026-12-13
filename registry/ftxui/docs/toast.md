# Toast

A notification: a toast in a small box, in the colour of its kind, which the app shows at the bottom right of the content and takes away by itself after three seconds.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/toast.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/toast.cpp`
- `src/components/toast.hpp`
- `src/components/toast.cpp` in `cmake/Components.cmake`

## Example

From `src/shell.cpp`, line 577:

```cpp
// at the bottom right, a column away from the edge
layers.push_back(ftxui::vbox({
    ftxui::filler(),
    ftxui::hbox({
        ftxui::filler(),
        components::toast(*toast_, t, width - 2),
        ftxui::emptyElement() | fixed_width(1),
    }),
}));
```
