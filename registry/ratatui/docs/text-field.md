# Text field

A one-line text field in a box (TextField), with a placeholder while it is empty: letters are typed in (q and ? too, while it has the focus), ← → Home End move the cursor, Backspace and Delete erase.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/text-field.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/text_field.rs`
- `pub mod text_field;` in `src/components/mod.rs`

## Example

From `src/pages/components.rs`, line 127:

```rust
let w = width.min(40);
let focused = app.focused(2);
doc.push(3, Some(2), move |a, b| g.field.render(Rect { width: w, ..a }, b, t, focused, tr("Your name"), tr("Type your name")));
```
