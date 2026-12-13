# Selectable list

A selectable list in a box: ↑ ↓ (k j), Home, End, Page Up and Page Down move the selected row, Enter or Space picks it, a click selects and picks the row under it. It is FTXUI's Menu, in a box and in the theme.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/list.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/list.cpp`
- `src/components/list.hpp`
- `src/components/list.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/components.cpp`, line 148:

```cpp
list_->title = tr("gallery.list.title");
list_->items.clear();
for (const i18n::Key folder : kFolders) {
  list_->items.push_back(tr(folder));
}
list_->width = std::min(width, 32);
doc.add(ftxui::vbox({
            list_->Render(),
            picked_ ? styled(tr("gallery.list.picked",
                                {{"folder", list_->items[static_cast<std::size_t>(*picked_)]}}),
                             t.text())
                    : styled(tr("gallery.list.none"), t.muted()),
        }),
        kList);
```
