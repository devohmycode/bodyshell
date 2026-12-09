# Alert

A message inside the page in an info, success, warning or danger tone, each with its icon: a title, a text and an optional action (`alert`).

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/alert.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/alert.rs`
- `mod alert;` in `src/controls.rs`
- `pub use alert::{alert, banner, info_bar};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 269:

```rust
let alerts = v_flex()
    .gap_2()
    .child(controls::alert(p, Tone::Info, tr("Information"), tr("A useful note, on a strip tinted with its tone."), None))
    .child(controls::alert(p, Tone::Success, tr("Success"), tr("The settings were saved."), None))
    .child(controls::alert(
        p,
        Tone::Warning,
        tr("Warning"),
        tr("The licence ends in three days."),
        Some(controls::button_of("demo-alert-renew", p, ButtonKind::Subtle, None, tr("Renew"), press(cx, tr_key("Renew")))),
    ))
    .child(controls::alert(p, Tone::Danger, tr("Error"), tr("The server cannot be reached."), None));
```
