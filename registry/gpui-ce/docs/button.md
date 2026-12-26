# Button

Primary, standard, accent, subtle and danger looks, disabled, with an icon or an icon alone named by its tooltip, one that starts something then stops it; Enter and Space press it (`button`, `button_of`, `run_button`, `icon_button`, `disabled_button`).

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/button.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/button.rs`
- 1 text in `locales/fr.toml`
- `mod button;` in `src/controls.rs`
- `pub use button::{ButtonKind, bar_button, button, button_of, disabled_button, icon_button, ringed, run_button};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 90:

```rust
let buttons = controls::panel(p)
    .child(
        h_flex()
            .flex_wrap()
            .gap_2()
            .items_center()
            .child(controls::button_of("demo-primary", p, ButtonKind::Primary, Some(L::Save), tr("Save"), press(cx, tr_key("Save"))))
            .child(controls::button("demo-standard", p, tr("Standard"), press(cx, tr_key("Standard"))))
            .child(controls::button_of("demo-accent", p, ButtonKind::Accent, None, tr("Accent"), press(cx, tr_key("Accent"))))
            .child(controls::button_of("demo-subtle", p, ButtonKind::Subtle, None, tr("Subtle"), press(cx, tr_key("Subtle"))))
            .child(controls::button_of("demo-danger", p, ButtonKind::Danger, Some(L::TriangleAlert), tr("Delete"), press(cx, tr_key("Delete"))))
            .child(controls::disabled_button(p, tr("Unavailable")))
            .child(controls::icon_button("demo-icon", p, L::Bell, tr("An icon button, named by its tooltip"), press(cx, tr_key("Icon button")))),
    )
    .child(div().text_xs().text_color(p.text_secondary).child(tr_with("Last action: {action}", &[("action", &last_action)])));
```
