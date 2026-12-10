# Progress bar

How far a task has gone, filled with the accent; when the total is unknown, a stretch runs along the track (still where the animations are off).

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/progress-bar.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/progress_bar.rs`
- `mod progress_bar;` in `src/controls.rs`
- `pub use progress_bar::{progress, progress_indeterminate};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 295:

```rust
page.push(controls::card(
    p,
    L::Download,
    tr("Progress bar"),
    Some(&tr_with("{level}% done: here it follows the slider's value", &[("level", &level)])),
    div().w(px(220.)).child(controls::progress(p, f32::from(level) / 100.)).into_any_element(),
));
page.push(controls::card(
    p,
    L::Loader,
    tr("Progress bar, total unknown"),
    Some(tr("For a task nobody knows the length of")),
    div().w(px(220.)).child(controls::progress_indeterminate("demo-progress-unknown", p, tr("Loading"), moving)).into_any_element(),
));
```
