# Confirm dialog

showConfirmDialog, Material's AlertDialog that asks before an action: the focus on Cancel, the destructive answer in the error colour, Escape as Cancel.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/confirm-dialog.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `lib/widgets/confirm_dialog.dart`
- `test/confirm_dialog_test.dart`

## Example

From `lib/pages/components_page.dart`, line 761:

```dart
Wrap(
  spacing: 16,
  runSpacing: 8,
  crossAxisAlignment: WrapCrossAlignment.center,
  children: [
    FilledButton.tonal(onPressed: _confirmDelete, child: Text(l10n.galleryDialogOpen)),
    if (deleted != null) Text(deleted ? l10n.galleryDialogDeleted : l10n.galleryDialogKept),
  ],
),
```
