# Toast

showToast, Material's SnackBar with an icon for its kind (info, success, warning, error) and an optional action: it goes away by itself, stays while the pointer is on it, never takes the focus and is announced.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/toast.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `lib/widgets/toast.dart`
- `test/toast_test.dart`

## Example

From `lib/pages/components_page.dart`, line 856:

```dart
Wrap(
  spacing: 12,
  runSpacing: 8,
  children: [
    OutlinedButton(
      onPressed: () => showToast(context, message: l10n.galleryToastInfo),
      child: Text(l10n.galleryLookInfo),
    ),
    OutlinedButton(
      onPressed: () => showToast(context, kind: ToastKind.success, message: l10n.galleryStatusSavedText),
      child: Text(l10n.galleryLookSuccess),
    ),
    OutlinedButton(
      onPressed: () => showToast(context, kind: ToastKind.warning, message: l10n.galleryStatusDiskText),
      child: Text(l10n.galleryLookWarning),
    ),
    OutlinedButton(
      onPressed: () => showToast(
        context,
        kind: ToastKind.error,
        message: l10n.galleryStatusFailedText,
        actionLabel: l10n.galleryRetry,
        onAction: retry,
      ),
      child: Text(l10n.galleryLookError),
    ),
  ],
),
```
