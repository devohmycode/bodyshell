# Progress bar

Material's LinearProgressIndicator with its value in words, or without a value while the total is unknown.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/progress-bar.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 786:

```dart
AnimatedBuilder(
  animation: _copy,
  builder: (context, _) {
    final value = percent.format(_copy.value);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(child: Text(preparing ? l10n.galleryPreparing : l10n.galleryProgress)),
            if (!preparing) Text(value),
          ],
        ),
        const SizedBox(height: 8),
        // Without a value, the bar says that the total is not known yet.
        LinearProgressIndicator(
          value: preparing ? null : _copy.value,
          semanticsLabel: preparing ? l10n.galleryPreparing : l10n.galleryProgress,
        ),
        const SizedBox(height: 16),
        FilledButton.tonal(
          onPressed: preparing || _copy.isAnimating ? null : _startCopy,
          child: Text(l10n.galleryProgressStart),
        ),
      ],
    );
  },
),
```
