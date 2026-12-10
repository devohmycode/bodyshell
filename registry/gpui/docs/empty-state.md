# Empty state

What a page shows while it has nothing yet: an icon, a title, a text and an optional action. gpui-component's Empty, dressed in the palette.

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/empty-state.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/empty_state.rs`
- `mod empty_state;` in `src/controls.rs`
- `pub use empty_state::empty_state;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 369:

```rust
let create = controls::button_of("demo-empty", p, ButtonKind::Accent, Some(L::Plus), tr("Create a project"), say(Severity::Info, tr_key("An app would create the project here.")));
page.push(controls::empty_state(p, L::Inbox, tr("No project yet"), tr("Your projects show here once you create one."), Some(create)));
```
