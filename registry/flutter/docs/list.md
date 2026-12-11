# List

Material's ListTile under KeyboardSelection: one tab stop, the arrows, Home, End and the first letters select, Enter or a double click opens, the selection in the theme's colours.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/list.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- the components it uses: [keyboard-selection](keyboard-selection.md)

## Example

From `lib/pages/components_page.dart`, line 651:

```dart
// One tab stop for the list: the arrows, Home, End and the first letters select, Enter opens
// (keyboard_selection.dart). A click selects, a double click opens.
KeyboardSelection(
  count: folders.length,
  selected: _folder,
  onSelected: (index) => setState(() => _folder = index),
  onOpen: open,
  labelOf: (index) => folders[index].$2,
  builder: (context, focused) => Column(
    children: [
      for (final (index, (icon, label)) in folders.indexed)
        GestureDetector(
          onDoubleTap: () => open(index),
          child: ListTile(
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(8),
              side: focused && _folder == index
                  ? BorderSide(color: scheme.primary, width: 2)
                  : BorderSide.none,
            ),
            leading: Icon(icon),
            title: Text(label),
            selectedColor: scheme.onSecondaryContainer,
            selectedTileColor: scheme.secondaryContainer,
            selected: _folder == index,
            onTap: () => setState(() => _folder = index),
          ),
        ),
    ],
  ),
),
const SizedBox(height: 8),
Text(
  opened == null ? l10n.galleryListHint : l10n.galleryListOpened(folders[opened].$2),
  style: theme.textTheme.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
),
```
