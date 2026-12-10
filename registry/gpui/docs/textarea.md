# Text area

Several lines of text that grow with what is typed from two to six lines, then scroll, with the text field's label, hint and error. gpui-component's Textarea, dressed in the palette.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/textarea.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/textarea.rs`
- the components it uses: [text-field](text-field.md)
- `mod textarea;` in `src/controls.rs`
- `pub use textarea::textarea;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 131:

```rust
let written = shell.notes_input.read(cx).value().chars().count();
let notes_note = if written > NOTES_MAX {
    Note::Error(tr_with("{count} characters: keep it under {max}", &[("count", &written), ("max", &NOTES_MAX)]).into())
} else {
    Note::Hint(tr_with("{count} of {max} characters. The field grows up to six lines, then scrolls.", &[("count", &written), ("max", &NOTES_MAX)]).into())
};
page.push(controls::panel(p).child(controls::textarea("demo-notes", p, tr("About you"), &shell.notes_input, notes_note, false)).into_any_element());
```
