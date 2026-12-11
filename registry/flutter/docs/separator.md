# Separator

Material's Divider and VerticalDivider, a line between groups, horizontal or vertical.

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/separator.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 990:

```dart
Wrap(
  crossAxisAlignment: WrapCrossAlignment.center,
  children: [
    Text(l10n.gallerySeparatorFiles),
    const SizedBox(height: 24, child: VerticalDivider(width: 32)),
    Text(l10n.gallerySeparatorShared),
    const SizedBox(height: 24, child: VerticalDivider(width: 32)),
    Text(l10n.gallerySeparatorTrash),
  ],
),
const Divider(height: 32),
```
