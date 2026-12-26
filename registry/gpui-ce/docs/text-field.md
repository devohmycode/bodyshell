# Text field

One line of text round a GPUI Kit `InputState`, in a form field: label that focuses it, placeholder, hint or error under it, disabled (`field`, `text_input`, `text_field`).

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/text-field.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/context_menu.rs`
- `src/controls/text_field.rs`
- 4 texts in `locales/fr.toml`
- `mod context_menu;` in `src/controls.rs`
- `pub use context_menu::{ContextMenuExt, MenuItem, close_context_menu, context_menu_layer, edit_menu, open_context_menu};` in `src/controls.rs`
- `mod text_field;` in `src/controls.rs`
- `pub use text_field::{Note, field, text_field, text_input};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 117:

```rust
let name_error = typed.chars().any(|c| c.is_ascii_digit());
let name_note = if name_error {
    Note::Error(tr("A first name has no digits").into())
} else if typed.trim().is_empty() {
    Note::Hint(tr("Type a first name to see the text follow what you type").into())
} else {
    Note::Hint(tr_with("Hello, {name}!", &[("name", &typed.trim())]).into())
};
let name_focus = shell.name_input.read(cx).focus_handle(cx);
let name_field = controls::field("demo-name-label", p, tr("First name"), name_focus, controls::text_input(p, &shell.name_input, tr("First name"), name_error, false), Some(name_note));
let locked_focus = shell.locked_input.read(cx).focus_handle(cx);
let locked_field = controls::field(
    "demo-locked-label",
    p,
    tr("Organisation"),
    locked_focus,
    controls::text_input(p, &shell.locked_input, tr("Organisation"), false, true),
    Some(Note::Hint(tr("A disabled field: it cannot be changed here").into())),
);
let text_fields = controls::panel(p).child(h_flex().flex_wrap().gap_4().items_start().child(div().w(px(260.)).child(name_field)).child(div().w(px(260.)).child(locked_field)));
```
