# Alert

A message inside the page, on a strip tinted with its kind's colour: info, success, warning and error, each with its icon, an optional title and an optional action.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/alert.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/alert.rs`
- `mod alert;` in `src/controls.rs`
- `pub use alert::{alert, info_bar};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 337:

```rust
let clean_up = controls::button("demo-alert-action", p, tr("Clean up"), press(cx, tr_key("Clean up")));
page.push(
    controls::panel(p)
        .child(controls::alert(p, Severity::Info, None, tr("A useful piece of information, on a band tinted with the accent colour."), None))
        .child(controls::alert(p, Severity::Success, None, tr("The backup went well."), None))
        .child(controls::alert(p, Severity::Warning, Some(tr("Almost out of space").into()), tr("Free some space before the next backup."), Some(clean_up)))
        .child(controls::alert(p, Severity::Error, None, tr("The last backup failed: the drive was not found."), None))
        .into_any_element(),
);
```
