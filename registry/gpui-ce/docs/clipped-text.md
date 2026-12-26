# Clipped text

A line of text that ends with an ellipsis where the room runs out: its whole text then shows on hover, and while the Tab key is on it; one that fits is plain text (`clipped`, and `clipped_inside` for the text of a row or of a button).

## Installing

```bash
npx create-bodyshell add clipped-text                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/clipped-text.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/clipped_text.rs`
- the components it uses: [tooltip](tooltip.md)
- `mod clipped_text;` in `src/controls.rs`
- `pub use clipped_text::{clipped, clipped_inside};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 451:

```rust
let name = |id: &'static str, name: &'static str| {
    h_flex()
        .gap_2()
        .items_center()
        .child(Icon::new(L::FileText).size(px(14.)).flex_shrink_0().text_color(p.text_secondary))
        .child(div().flex_1().min_w_0().text_sm().child(controls::clipped(id, p, tr(name))))
};
let clipped = controls::panel(p)
    .child(
        v_flex()
            .w(px(320.))
            .max_w_full()
            .gap_2()
            .child(name("demo-clipped", tr_key("Minutes of the March meeting, with the budget, the people who came and the questions left for April.pdf")))
            .child(name("demo-whole", tr_key("Budget.xlsx"))),
    )
    .child(div().text_xs().text_color(p.text_secondary).child(tr("Point at the name that is cut, or reach it with Tab, to read it whole. The one that fits is plain text.")));
```
