# Button

Runs an action: accent, standard, subtle (ghost) and danger looks, a disabled state, an icon with its text or alone (named by its tooltip). Tab reaches it, Enter and Space press it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/button.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/button.rs`
- the components it uses: [tooltip](tooltip.md)
- `mod button;` in `src/controls.rs`
- `pub use button::{ButtonKind, button, button_of, disabled_button, icon_button};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 90:

```rust
page.push(
    controls::panel(p)
        .child(
            h_flex()
                .flex_wrap()
                .gap_2()
                .items_center()
                .child(controls::button_of("demo-accent", p, ButtonKind::Accent, None, tr("Save"), press(cx, tr_key("Save"))))
                .child(controls::button("demo-standard", p, tr("Standard"), press(cx, tr_key("Standard"))))
                .child(controls::button_of("demo-subtle", p, ButtonKind::Subtle, None, tr("Subtle"), press(cx, tr_key("Subtle"))))
                .child(controls::button_of("demo-danger", p, ButtonKind::Danger, None, tr("Delete"), press(cx, tr_key("Delete"))))
                .child(controls::disabled_button(p, tr("Unavailable"))),
        )
        .child(
            h_flex()
                .flex_wrap()
                .gap_2()
                .items_center()
                .child(controls::button_of("demo-icon-text", p, ButtonKind::Standard, Some(L::Download), tr("Download"), press(cx, tr_key("Download"))))
                .child(controls::icon_button("demo-icon", p, L::Bell, tr("Notifications"), press(cx, tr_key("Notifications")), cx)),
        )
        .child(div().text_xs().text_color(p.text_secondary).child(tr_with("Last action: {action}", &[("action", &last_action)])))
        .into_any_element(),
);
```
