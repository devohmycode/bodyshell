# Radio group

Flutter's RadioGroup with Material's RadioListTile: one tab stop for the group, the arrows move the choice.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/radio-group.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 373:

```dart
Text(l10n.gallerySync, style: theme.textTheme.titleSmall),
// The group is one tab stop; the arrows move the choice.
RadioGroup<SyncChoice>(
  groupValue: _sync,
  onChanged: (value) => setState(() => _sync = value ?? _sync),
  child: Column(
    children: [
      RadioListTile<SyncChoice>(
        contentPadding: EdgeInsets.zero,
        value: SyncChoice.always,
        title: Text(l10n.gallerySyncAlways),
      ),
      RadioListTile<SyncChoice>(
        contentPadding: EdgeInsets.zero,
        value: SyncChoice.wifi,
        title: Text(l10n.gallerySyncWifi),
      ),
      RadioListTile<SyncChoice>(
        contentPadding: EdgeInsets.zero,
        value: SyncChoice.never,
        title: Text(l10n.gallerySyncNever),
      ),
    ],
  ),
),
```
