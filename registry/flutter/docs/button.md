# Button

Material's FilledButton (primary), FilledButton.tonal (secondary), TextButton (quiet), a FilledButton in the error colours (danger), OutlinedButton and ElevatedButton, with an icon (FilledButton.icon) or alone (IconButton, named by its tooltip); Enter and Space press it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/button.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 238:

```dart
Wrap(
  spacing: 12,
  runSpacing: 12,
  crossAxisAlignment: WrapCrossAlignment.center,
  children: [
    // Primary, secondary, quiet and danger, then Material's other looks.
    FilledButton(onPressed: () => _did(l10n.galleryFilled), child: Text(l10n.galleryFilled)),
    FilledButton.tonal(onPressed: () => _did(l10n.galleryTonal), child: Text(l10n.galleryTonal)),
    TextButton(onPressed: () => _did(l10n.galleryText), child: Text(l10n.galleryText)),
    FilledButton(
      style: FilledButton.styleFrom(backgroundColor: scheme.error, foregroundColor: scheme.onError),
      onPressed: () => _did(l10n.galleryDanger),
      child: Text(l10n.galleryDanger),
    ),
    OutlinedButton(onPressed: () => _did(l10n.galleryOutlined), child: Text(l10n.galleryOutlined)),
    ElevatedButton(onPressed: () => _did(l10n.galleryElevated), child: Text(l10n.galleryElevated)),
    FilledButton.icon(
      onPressed: () => _did(l10n.galleryAdd),
      icon: const Icon(Icons.add),
      label: Text(l10n.galleryAdd),
    ),
    FilledButton(onPressed: null, child: Text(l10n.galleryDisabled)),
    // An icon alone says what it is in its tooltip, which is also its accessible name.
    IconButton(
      isSelected: _favourite,
      icon: const Icon(Icons.favorite_border),
      selectedIcon: const Icon(Icons.favorite),
      tooltip: l10n.galleryFavourite,
      onPressed: () => setState(() => _favourite = !_favourite),
    ),
  ],
),
```
