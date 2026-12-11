# Switch

Material's SwitchListTile, applied at once; the label toggles it, Space too, and assistive technology hears whether it is on.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/switch.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 364:

```dart
SwitchListTile(
  contentPadding: EdgeInsets.zero,
  value: _notifications,
  onChanged: (value) => setState(() => _notifications = value),
  title: Text(l10n.gallerySwitch),
),
```
