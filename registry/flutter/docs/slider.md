# Slider

Material's Slider with a step and its value shown; the arrows move it, and the gallery adds Page Up, Page Down, Home and End.

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/slider.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 434:

```dart
Row(
  children: [
    Text(l10n.galleryVolume, style: theme.textTheme.titleSmall),
    Expanded(
      // Material's slider takes the arrows; Home, End, Page Up and Page Down come from here.
      child: CallbackShortcuts(
        bindings: {
          const SingleActivator(LogicalKeyboardKey.home): () => setVolume(0),
          const SingleActivator(LogicalKeyboardKey.end): () => setVolume(100),
          const SingleActivator(LogicalKeyboardKey.pageUp): () => setVolume(_volume + 25),
          const SingleActivator(LogicalKeyboardKey.pageDown): () => setVolume(_volume - 25),
        },
        child: Slider(
          value: _volume,
          max: 100,
          divisions: 20,
          label: '${_volume.round()}',
          onChanged: setVolume,
        ),
      ),
    ),
    SizedBox(width: 32, child: Text('${_volume.round()}', textAlign: TextAlign.end)),
  ],
),
```
