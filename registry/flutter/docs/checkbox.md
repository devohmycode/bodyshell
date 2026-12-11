# Checkbox

Material's CheckboxListTile, on, off or mixed (tristate) for a box that stands for others; the label toggles it, Space too.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/checkbox.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 325:

```dart
CheckboxListTile(
  contentPadding: EdgeInsets.zero,
  controlAffinity: ListTileControlAffinity.leading,
  value: _remember,
  onChanged: (value) => setState(() => _remember = value ?? false),
  title: Text(l10n.galleryCheck),
),
// A box that stands for the boxes under it is mixed while only some of them are on.
CheckboxListTile(
  contentPadding: EdgeInsets.zero,
  controlAffinity: ListTileControlAffinity.leading,
  tristate: true,
  value: _news && _tips ? true : (_news || _tips ? null : false),
  onChanged: (_) => setState(() => _news = _tips = !(_news && _tips)),
  title: Text(l10n.galleryCheckAll),
),
Padding(
  padding: const EdgeInsetsDirectional.only(start: 32),
  child: Column(
    children: [
      CheckboxListTile(
        contentPadding: EdgeInsets.zero,
        controlAffinity: ListTileControlAffinity.leading,
        value: _news,
        onChanged: (value) => setState(() => _news = value ?? false),
        title: Text(l10n.galleryCheckNews),
      ),
      CheckboxListTile(
        contentPadding: EdgeInsets.zero,
        controlAffinity: ListTileControlAffinity.leading,
        value: _tips,
        onChanged: (value) => setState(() => _tips = value ?? false),
        title: Text(l10n.galleryCheckTips),
      ),
    ],
  ),
),
```
