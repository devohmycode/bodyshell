# Spinner

Material's CircularProgressIndicator with a label for assistive technology, shown while a task runs; it holds still where the system asks for reduced motion.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/spinner.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 817:

```dart
Wrap(
  spacing: 16,
  runSpacing: 8,
  crossAxisAlignment: WrapCrossAlignment.center,
  children: [
    FilledButton.tonal(onPressed: refreshing ? null : _refresh, child: Text(l10n.galleryRefresh)),
    if (refreshing)
      SizedBox.square(
        dimension: 24,
        child: CircularProgressIndicator(
          strokeWidth: 3,
          // Where the system asks for less motion, the spinner holds still.
          value: MediaQuery.disableAnimationsOf(context) ? 0.75 : null,
          semanticsLabel: l10n.galleryRefreshing,
        ),
      )
    else if (_refreshed)
      Text(l10n.galleryRefreshed),
  ],
),
```
