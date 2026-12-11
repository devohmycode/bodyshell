# Collapsible

Material's ExpansionTile: a click, Enter or Space opens and closes it, and assistive technology hears whether it is open.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/collapsible.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 1003:

```dart
// Material's tile opens and closes with a click, Enter or Space, and tells assistive technology whether
// it is open.
ExpansionTile(
  tilePadding: EdgeInsets.zero,
  shape: const Border(),
  collapsedShape: const Border(),
  expandedCrossAxisAlignment: CrossAxisAlignment.start,
  childrenPadding: const EdgeInsets.only(bottom: 8),
  title: Text(l10n.galleryAdvanced),
  children: [Text(l10n.galleryAdvancedText)],
),
```
