# Dialog

Material's AlertDialog opened by showDialog: a title, content and actions; the focus stays inside, Escape closes it and the focus goes back to what opened it.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/dialog.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 747:

```dart
// Flutter's dialog keeps the focus inside while it is open, closes with Escape and gives the focus back
// to the button that opened it. The dialog itself is _RenameDialog, below.
Wrap(
  spacing: 16,
  runSpacing: 8,
  crossAxisAlignment: WrapCrossAlignment.center,
  children: [
    OutlinedButton(onPressed: _rename, child: Text(l10n.galleryRenameOpen)),
    Text(l10n.galleryProjectNow(_projectName ?? l10n.galleryNameHint)),
  ],
),
```

From `lib/pages/components_page.dart`, line 1022:

```dart
/// A dialog with a title, a field and two actions. It answers the name typed, or null when it is cancelled.
class _RenameDialog extends StatefulWidget {
  const _RenameDialog({required this.name});

  final String name;

  @override
  State<_RenameDialog> createState() => _RenameDialogState();
}

class _RenameDialogState extends State<_RenameDialog> {
  late final TextEditingController _name = TextEditingController(text: widget.name);

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return AlertDialog(
      title: Text(l10n.galleryRenameTitle),
      content: SizedBox(
        width: 360,
        child: TextField(
          controller: _name,
          autofocus: true,
          decoration: InputDecoration(labelText: l10n.galleryName),
          onSubmitted: (value) => Navigator.of(context).pop(value),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(MaterialLocalizations.of(context).cancelButtonLabel),
        ),
        FilledButton(onPressed: () => Navigator.of(context).pop(_name.text), child: Text(l10n.galleryMenuRename)),
      ],
    );
  }
}
```
