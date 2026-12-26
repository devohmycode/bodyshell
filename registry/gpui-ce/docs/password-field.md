# Password field

One line of text round a GPUI Kit `InputState`, hidden as it is typed, with a button that shows it, then hides it again; for a form field, as the text field (`password_field`).

## Installing

```bash
npx create-bodyshell add password-field                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/password-field.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/password_field.rs`
- the components it uses: [button](button.md), [text-field](text-field.md)
- 2 texts in `locales/fr.toml`
- `mod password_field;` in `src/controls.rs`
- `pub use password_field::password_field;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 140:

```rust
let password_short = (1..PASSWORD_MIN).contains(&password_len);
let password_note = if password_short {
    Note::Error(tr_with("Too short: {count} of {min} characters", &[("count", &password_len), ("min", &PASSWORD_MIN)]).into())
} else {
    Note::Hint(tr("The eye at its end shows what is typed").into())
};
let password_focus = shell.password_input.read(cx).focus_handle(cx);
let password_control = controls::password_field(p, &shell.password_input, tr("Password"), password_short, false);
let password_field = controls::field("demo-password-label", p, tr("Password"), password_focus, password_control, Some(password_note));
let password = controls::panel(p).child(div().w(px(260.)).child(password_field));
```
