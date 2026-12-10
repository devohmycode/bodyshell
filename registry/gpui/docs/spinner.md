# Spinner

Something going on for a time nobody knows: gpui-component's Spinner beside its label, which assistive technology reads; still where the animations are off.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/spinner.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/spinner.rs`
- `mod spinner;` in `src/controls.rs`
- `pub use spinner::spinner;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 312:

```rust
let task = if demo.busy { controls::spinner("demo-spinner", p, tr("Working…"), moving) } else { controls::button("demo-task", p, tr("Start a task"), start_task(cx)) };
page.push(controls::card(p, L::LoaderCircle, tr("Spinner"), Some(tr("Something is going on for a time nobody knows; it stops when the task ends")), task));
```
