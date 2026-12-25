# Spinner

Something is going on: named for assistive technology, it turns, or only breathes where the system asks for less motion (`spinner`).

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/spinner.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/spinner.rs`
- `mod spinner;` in `src/controls.rs`
- `pub use spinner::{slow_spinner, spinner};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 282:

```rust
let spinner = controls::panel(p)
    .child(
        h_flex()
            .gap_3()
            .items_center()
            .children(working.then(|| controls::spinner("demo-spinner", p, 16., tr("Loading"))))
            .child(div().flex_1().text_sm().child(if working { tr("Loading") } else { tr("Done") }))
            .child(controls::run_button(
                "demo-work",
                p,
                ButtonKind::Standard,
                L::Play,
                tr("Start"),
                working,
                act(cx, |this, _| this.demo.working = true),
                act(cx, |this, _| this.demo.working = false),
            )),
    )
    .children(working.then(|| {
        h_flex()
            .gap_3()
            .items_center()
            .child(controls::slow_spinner("demo-slow-spinner", p, 16., tr("Loading")))
            .child(div().text_xs().text_color(p.text_secondary).child(tr("For minutes: it turns in steps, which draws less")))
    }));
```
