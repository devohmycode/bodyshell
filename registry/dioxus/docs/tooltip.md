# Tooltip

A short text above a control, shown after a short delay on hover and on keyboard focus, hidden with Escape; the control is described by it (aria-describedby).

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/tooltip.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/tooltip.css`
- `src/components/tooltip.rs`
- `mod tooltip;` in `src/components/mod.rs`
- `pub use tooltip::Tooltip;` in `src/components/mod.rs`
- `include_str!("tooltip.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 522:

```rust
#[component]
fn TooltipDemo() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Info,
            title: tr("Tooltip"),
            description: tr("On hover or keyboard focus, after a short delay; Escape hides it"),
            Tooltip { text: tr("Saves the document (Ctrl+S)"),
                Button { label: tr("Save"), onclick: move |_| notify(ToastKind::Success, tr("Saved")) }
            }
            Tooltip { text: tr("Copies a link to the document"),
                Button { label: tr("Share"), kind: ButtonKind::Subtle, onclick: move |_| {} }
            }
        }
    }
}
```
