# Progress bar

How far a task has gone, with its value, or a stretch that runs along it while the total is unknown (`progress_bar`).

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/progress-bar.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/progress_bar.rs`
- `mod progress_bar;` in `src/controls.rs`
- `pub use progress_bar::progress_bar;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 237:

```rust
let progress = controls::panel(p)
    .child(div().text_xs().text_color(p.text_secondary).child(tr_with("{level}% (it follows the slider)", &[("level", &level)])))
    .child(controls::progress_bar("demo-progress", p, Some(f32::from(level) / 100.), tr("Progress")))
    .child(div().text_xs().text_color(p.text_secondary).child(if working { tr("The total is not known yet") } else { tr("Stopped") }))
    .children(working.then(|| controls::progress_bar("demo-progress-unknown", p, None, tr("Progress"))));
```
