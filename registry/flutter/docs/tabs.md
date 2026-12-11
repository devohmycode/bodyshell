# Tabs

Material's TabBar under KeyboardSelection: one tab stop for the row, the arrows, Home and End go from tab to tab, the selected tab is marked.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/tabs.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- the components it uses: [keyboard-selection](keyboard-selection.md)

## Example

From `lib/pages/components_page.dart`, line 597:

```dart
// One tab stop for the row; the arrows, Home and End go from tab to tab (keyboard_selection.dart).
// Page Up and Page Down are left to the page, which scrolls.
KeyboardSelection(
  axis: Axis.horizontal,
  pageSize: null,
  count: tabs.length,
  selected: _tabs.index,
  onSelected: _tabs.animateTo,
  builder: (context, focused) => TabBar(
    controller: _tabs,
    tabs: [for (final (label, _) in tabs) Tab(text: label)],
    // While the keyboard is on the row, a ring goes round the selected tab.
    indicator: focused
        ? ShapeDecoration(
            shape: RoundedRectangleBorder(
              side: BorderSide(color: scheme.primary, width: 2),
              borderRadius: BorderRadius.circular(8),
            ),
          )
        : null,
    indicatorSize: focused ? TabBarIndicatorSize.tab : null,
  ),
),
Padding(padding: const EdgeInsets.all(16), child: Text(tabs[_tabs.index].$2)),
```
