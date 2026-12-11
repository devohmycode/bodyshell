# Card

Material's Card in the theme's surface colour (cardTheme), holding a title, content and actions.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/card.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 962:

```dart
Card(
  child: Padding(
    padding: const EdgeInsets.all(16),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Semantics(header: true, child: Text(l10n.galleryCardTitle, style: theme.textTheme.titleMedium)),
        const SizedBox(height: 8),
        Text(l10n.galleryCardText),
        const SizedBox(height: 12),
        OverflowBar(
          alignment: MainAxisAlignment.end,
          spacing: 8,
          children: [
            TextButton(onPressed: () => _did(l10n.galleryCardLater), child: Text(l10n.galleryCardLater)),
            FilledButton.tonal(
              onPressed: () => _did(l10n.galleryCardOpen),
              child: Text(l10n.galleryCardOpen),
            ),
          ],
        ),
      ],
    ),
  ),
),
```
