# Tabs

Switches between panels of one page: widgets::tabs, a tab list that is one stop of Tab, whose selected tab is marked and followed by the arrow keys, Home and End.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/tabs.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/tabs.rs`
- `mod tabs;` in `src/widgets.rs`
- `pub use tabs::tabs;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 337:

```rust
widgets::card(ui, look, |ui| {
    widgets::tabs(ui, look, &TABS.map(|(name, _)| tr(name)), &mut state.tab);
    ui.label(tr(TABS[state.tab].1));
});
```
