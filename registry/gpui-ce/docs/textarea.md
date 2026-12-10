# Text area

Several lines round a GPUI Kit `TextareaState`: it grows with its text up to a height, then scrolls; same label, hint and error as the text field (`textarea`).

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/textarea.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/textarea.rs`
- the components it uses: [text-field](text-field.md)
- `mod textarea;` in `src/controls.rs`
- `pub use textarea::textarea;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 113:

```rust
let notes_note = if notes_len > NOTES_MAX {
    Note::Error(tr_with("{count} characters: keep it under {max}", &[("count", &notes_len), ("max", &NOTES_MAX)]).into())
} else {
    Note::Hint(tr_with("{count} / {max} characters. It grows up to six lines, then scrolls.", &[("count", &notes_len), ("max", &NOTES_MAX)]).into())
};
let notes_focus = shell.notes_input.read(cx).focus_handle(cx);
let notes = controls::field("demo-notes-label", p, tr("About you"), notes_focus, controls::textarea(p, &shell.notes_input, tr("About you"), notes_len > NOTES_MAX, false), Some(notes_note));
let textarea = controls::panel(p).child(div().max_w(px(540.)).child(notes));
```
