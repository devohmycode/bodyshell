# Alert

InlineAlert, a message inside the page: info, success, warning or error, each with its icon and colour, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/alert.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `lib/widgets/inline_alert.dart`
- `test/inline_alert_test.dart`

## Example

From `lib/pages/components_page.dart`, line 889:

```dart
InlineAlert(kind: AlertKind.info, title: l10n.galleryAlertInfo, text: l10n.galleryAlertInfoText),
const SizedBox(height: 8),
InlineAlert(kind: AlertKind.success, title: l10n.galleryStatusSaved, text: l10n.galleryStatusSavedText),
const SizedBox(height: 8),
InlineAlert(kind: AlertKind.warning, title: l10n.galleryStatusDisk, text: l10n.galleryStatusDiskText),
const SizedBox(height: 8),
InlineAlert(
  kind: AlertKind.error,
  title: l10n.galleryStatusFailed,
  text: l10n.galleryStatusFailedText,
  action: TextButton(onPressed: retry, child: Text(l10n.galleryRetry)),
),
```
