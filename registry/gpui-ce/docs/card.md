# Card

A framed group on the cards' surface: a title, content and actions (`card_with`), or a setting row (`card`, `panel`).

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/card.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/card.rs`
- `mod card;` in `src/controls.rs`
- `pub use card::{card, card_body, card_with, panel, shell};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 310:

```rust
let cards = v_flex()
    .gap_2()
    .child(controls::card_with(
        p,
        tr("Weekly report"),
        div().text_sm().text_color(p.text_secondary).child(tr("Twelve tasks done, three in review, one late.")).into_any_element(),
        vec![
            controls::button_of("demo-card-later", p, ButtonKind::Subtle, None, tr("Later"), press(cx, tr_key("Later"))),
            controls::button_of("demo-card-open", p, ButtonKind::Primary, None, tr("Open"), press(cx, tr_key("Open"))),
        ],
    ))
    .child(controls::card(p, L::Bell, tr("Setting card"), Some(tr("An icon, a title, a line under it and a control")), controls::switch("demo-card-switch", p, switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))));
```
