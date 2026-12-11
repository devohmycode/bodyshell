# Dropdown menu

Material's PopupMenuButton: items with their shortcuts, a separator (PopupMenuDivider), a checked item (CheckedPopupMenuItem) and a disabled item; the arrows move, Enter chooses, Escape closes it and gives the focus back.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/dropdown-menu.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 278:

```dart
// A menu in a route of its own, so that the arrow keys stay in it. From the button of a MenuAnchor in
// a page that scrolls, the Down arrow goes to the next control of the page instead of the menu.
PopupMenuButton<_MenuAction>(
  icon: const Icon(Icons.more_vert),
  tooltip: l10n.galleryMore,
  onSelected: (action) => _menu(action, l10n),
  itemBuilder: (context) => [
    item(_MenuAction.rename, Icons.edit_outlined, l10n.galleryMenuRename, keys: shortcut('R')),
    item(_MenuAction.duplicate, Icons.copy_outlined, l10n.galleryMenuDuplicate, keys: shortcut('D')),
    const PopupMenuDivider(),
    CheckedPopupMenuItem(value: _MenuAction.pin, checked: _pinned, child: Text(l10n.galleryMenuPin)),
    // Disabled: shown, skipped by the arrows, not chosen by a click.
    item(_MenuAction.move, Icons.drive_file_move_outlined, l10n.galleryMenuMove),
  ],
),
```
