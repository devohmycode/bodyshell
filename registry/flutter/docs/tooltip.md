# Tooltip

FocusTooltip, Material's Tooltip made to show on keyboard focus as on hover, after a short delay, and to hide with Escape.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/tooltip.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `lib/widgets/focus_tooltip.dart`
- `test/focus_tooltip_test.dart`

## Example

From `lib/pages/components_page.dart`, line 295:

```dart
FocusTooltip(
  message: l10n.galleryTooltipText,
  child: OutlinedButton.icon(
    onPressed: () => _did(l10n.galleryTooltipButton),
    icon: const Icon(Icons.save_outlined),
    label: Text(l10n.galleryTooltipButton),
  ),
),
```
