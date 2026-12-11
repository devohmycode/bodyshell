# Empty state

EmptyState, what a page shows while it has nothing yet: an icon, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/empty-state.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `lib/widgets/empty_state.dart`
- `test/empty_state_test.dart`

## Example

From `lib/pages/components_page.dart`, line 941:

```dart
child: EmptyState(
  icon: Icons.folder_open_outlined,
  title: l10n.galleryEmptyTitle,
  text: l10n.galleryEmptyText,
  action: FilledButton.tonal(
    onPressed: () => showToast(context, message: l10n.galleryLastAction(l10n.galleryEmptyAction)),
    child: Text(l10n.galleryEmptyAction),
  ),
),
```
