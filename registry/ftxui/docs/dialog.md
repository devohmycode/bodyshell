# Confirmation dialog

A confirmation dialog with a title, a message and two buttons: ← → or Tab choose a button, Enter or Space presses it, Esc cancels; a dialog that deletes something starts on Cancel. The app shows it in the middle of the screen.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/dialog.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/dialog.cpp`
- `src/components/dialog.hpp`
- `src/components/dialog.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/components.cpp`, line 119:

```cpp
shell_.confirm({.title = tr("gallery.dialog.title"),
                .message = tr("gallery.dialog.text"),
                .confirm = tr("gallery.dialog.confirm"),
                .cancel = tr("dialog.cancel")},
               true, [this](bool confirmed) {
                 deleted_ = confirmed;
                 if (confirmed) {
                   shell_.notify(tr("gallery.dialog.done"), components::ToastKind::Success);
                 }
               });
```
