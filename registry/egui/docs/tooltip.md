# Tooltip

A short text about a control: egui's tooltip through widgets::tooltip, which shows it on hover and on keyboard focus after a short delay, hides it with Escape, and gives it to assistive technology as the control's description.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/tooltip.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/tooltip.rs`
- `mod tooltip;` in `src/widgets.rs`
- `pub use tooltip::tooltip;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 418:

```rust
widgets::setting(
    ui,
    look,
    tr("Tooltip"),
    tr("A short text about a control, for the pointer and the keyboard"),
    |ui| {
        widgets::tooltip(ui.button(tr("Share")), tr("Send a link to this page"));
    },
);
```
