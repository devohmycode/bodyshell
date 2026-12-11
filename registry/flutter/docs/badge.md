# Badge

Material's Badge, as a count on an icon or a small label, in neutral, accent, success, warning and danger looks.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/badge.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 906:

```dart
Wrap(
  spacing: 16,
  runSpacing: 12,
  crossAxisAlignment: WrapCrossAlignment.center,
  children: [
    Badge(
      label: const Text('3'),
      child: Icon(Icons.notifications_outlined, semanticLabel: l10n.gallerySwitch),
    ),
    for (final (label, background, foreground) in [
      (l10n.galleryLookNeutral, scheme.secondaryContainer, scheme.onSecondaryContainer),
      (l10n.galleryLookAccent, scheme.primary, scheme.onPrimary),
      (l10n.galleryLookSuccess, status.success, scheme.surface),
      (l10n.galleryLookWarning, status.warning, scheme.surface),
      (l10n.galleryLookDanger, scheme.error, scheme.onError),
    ])
      Badge(
        label: Text(label),
        backgroundColor: background,
        textColor: foreground,
        largeSize: 20,
        padding: const EdgeInsets.symmetric(horizontal: 8),
      ),
  ],
),
```
