# Text field

One line of text under its label (a press on the label puts the focus in it), with a placeholder, a hint or an error under it, and a disabled state. gpui-component's Input, dressed in the palette.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/text-field.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/text_field.rs`
- `mod text_field;` in `src/controls.rs`
- `pub use text_field::{Note, labelled_text_field, text_field};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 117:

```rust
let typed = shell.name_input.read(cx).value().to_string();
let greeting = if typed.trim().is_empty() { tr("Type a first name to see the text follow what you type").to_string() } else { tr_with("Hello, {name}!", &[("name", &typed.trim())]) };
let email = shell.email_input.read(cx).value().to_string();
let email_note = if email.is_empty() || email.contains('@') { Note::Hint(tr("Where the receipts go").into()) } else { Note::Error(tr("An email address holds an @").into()) };
page.push(
    controls::panel(p)
        .child(controls::labelled_text_field("demo-name", p, tr("First name"), &shell.name_input, Note::Hint(greeting.into()), false))
        .child(controls::labelled_text_field("demo-email", p, tr("Email"), &shell.email_input, email_note, false))
        .child(controls::labelled_text_field("demo-locked", p, tr("Organisation"), &shell.locked_input, Note::Hint(tr("Cannot be changed here").into()), true))
        .into_any_element(),
);
```
