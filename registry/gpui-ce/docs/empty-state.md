# Empty state

What a page shows while it has nothing yet: an icon, a title, a text and an optional action (`empty_state`).

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/empty-state.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/empty_state.rs`
- `mod empty_state;` in `src/controls.rs`
- `pub use empty_state::empty_state;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 300:

```rust
let empty = controls::panel(p).child(controls::empty_state(
    p,
    L::Inbox,
    tr("No messages yet"),
    tr("The messages you receive will show here."),
    Some(controls::button_of("demo-empty-write", p, ButtonKind::Primary, Some(L::Pencil), tr("Write one"), press(cx, tr_key("Write one")))),
));
```
