# Check box

A yes or no applied later: on, off and mixed. The whole row, label included, toggles it; Space flips it.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/checkbox.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/checkbox.rs`
- `mod checkbox;` in `src/controls.rs`
- `pub use checkbox::{Check, checkbox, checkbox_of};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 144:

```rust
let [gift, card] = demo.boxes;
let all = Check::of(usize::from(gift) + usize::from(card), 2);
page.push(
    controls::panel(p)
        .child(controls::checkbox("demo-check", p, checked, tr("Remind me"), act(cx, |this, _| this.demo.checked = !this.demo.checked)))
        .child(controls::checkbox_of(
            "demo-all",
            p,
            all,
            tr("All the extras"),
            act(cx, move |this, _| {
                let on = all != Check::On;
                this.demo.boxes = [on, on];
            }),
        ))
        .child(
            v_flex()
                .pl_6()
                .gap_2()
                .child(controls::checkbox("demo-gift", p, gift, tr("Gift wrap"), act(cx, |this, _| this.demo.boxes[0] = !this.demo.boxes[0])))
                .child(controls::checkbox("demo-card", p, card, tr("A card with a message"), act(cx, |this, _| this.demo.boxes[1] = !this.demo.boxes[1]))),
        )
        .into_any_element(),
);
```
