# Card

A framed group on the surface colour: a setting row (icon, title, text and its control) or a panel with a title, its content and its actions.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/card.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/card.rs`
- `mod card;` in `src/controls.rs`
- `pub use card::{card, panel, shell};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 377:

```rust
page.push(
    controls::panel(p)
        .child(div().text_sm().font_weight(FontWeight::SEMIBOLD).child(tr("Weekly report")))
        .child(div().text_sm().text_color(p.text_secondary).child(tr("A card holds a title, its content and its actions, on the surface colour.")))
        .child(
            h_flex()
                .gap_2()
                .justify_end()
                .child(controls::button("demo-card-later", p, tr("Later"), press(cx, tr_key("Later"))))
                .child(controls::button_of("demo-card-open", p, ButtonKind::Accent, None, tr("Open"), press(cx, tr_key("Open")))),
        )
        .into_any_element(),
);
```
