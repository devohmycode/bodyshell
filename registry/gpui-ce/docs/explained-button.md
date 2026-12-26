# Disabled button with its reason

A button that cannot be pressed and says why in its tooltip, on hover and on the Tab key, which reaches it (`explained_button`).

## Installing

```bash
npx create-bodyshell add explained-button                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/explained-button.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/explained_button.rs`
- the components it uses: [tooltip](tooltip.md)
- `mod explained_button;` in `src/controls.rs`
- `pub use explained_button::explained_button;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 108:

```rust
let create = if typed.trim().is_empty() {
    controls::explained_button("demo-create", p, tr("Create the account"), tr("Type a first name in the field below: the button can then be pressed."))
} else {
    controls::button("demo-create", p, tr("Create the account"), press(cx, tr_key("Create the account")))
};
let explained = controls::card(p, L::Ban, tr("Disabled button with its reason"), Some(tr("Point at it, or reach it with Tab, to read what is missing")), create);
```
