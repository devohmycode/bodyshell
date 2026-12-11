# Select

Material's DropdownMenu in select-only mode: Enter, Space or Alt+Down open it, the arrows move, Enter chooses, Escape closes it and keeps the value.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/select.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 535:

```dart
// Enter opens the list as Material has it; Space and Alt+Down open it too.
CallbackShortcuts(
  bindings: {
    const SingleActivator(LogicalKeyboardKey.space): _priorityMenu.open,
    const SingleActivator(LogicalKeyboardKey.arrowDown, alt: true): _priorityMenu.open,
  },
  child: DropdownMenu<String>(
    // A new language brings new labels: the menu starts again with them.
    key: ValueKey(l10n.localeName),
    menuController: _priorityMenu,
    // A list to choose from, not a field to type in: Enter opens it, the arrows move, Enter chooses,
    // Escape closes it and keeps the choice.
    selectOnly: true,
    requestFocusOnTap: true,
    width: 220,
    label: Text(l10n.galleryPriority),
    initialSelection: _priority,
    onSelected: (value) => setState(() => _priority = value ?? _priority),
    dropdownMenuEntries: [
      DropdownMenuEntry(value: 'low', label: l10n.galleryPriorityLow),
      DropdownMenuEntry(value: 'normal', label: l10n.galleryPriorityNormal),
      DropdownMenuEntry(value: 'high', label: l10n.galleryPriorityHigh),
    ],
  ),
),
```
