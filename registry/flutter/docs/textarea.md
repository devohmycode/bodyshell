# Textarea

Material's TextField on several lines (minLines, maxLines): it grows with its text up to six lines, then scrolls; same label, hint, error and counter as the text field.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/textarea.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `lib/pages/components_page.dart`, line 515:

```dart
// Three lines, growing with the text up to six, then scrolling.
TextField(
  controller: _notes,
  minLines: 3,
  maxLines: 6,
  keyboardType: TextInputType.multiline,
  maxLength: 200,
  maxLengthEnforcement: MaxLengthEnforcement.none,
  onChanged: (_) => setState(() {}),
  decoration: InputDecoration(
    labelText: l10n.galleryNotes,
    hintText: l10n.galleryNotesHint,
    helperText: l10n.galleryNotesHelp,
    alignLabelWithHint: true,
    errorText: _notes.text.characters.length > 200 ? l10n.galleryNotesTooLong : null,
  ),
),
```
