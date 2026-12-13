# Tabs

A row of tabs, ` General │ Display │ Advanced `: ← → (h l) open the tab before or after, a click the tab under it; the open one stands out, the others are muted. It is FTXUI's Menu, laid out in a row.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/tabs.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/tabs.cpp`
- `src/components/tabs.hpp`
- `src/components/tabs.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/components.cpp`, line 188:

```cpp
tabs_->titles.clear();
for (const i18n::Key tab : kTabs) {
  tabs_->titles.push_back(tr(tab));
}
const std::string& open = tabs_->titles[static_cast<std::size_t>(tabs_->selected) % tabs_->titles.size()];
doc.add(ftxui::vbox({
            tabs_->Render(),
            ftxui::hbox({ftxui::text(" "), styled(tr("gallery.tabs.open", {{"tab", open}}), t.text())}),
        }),
        kTabBar);
```
