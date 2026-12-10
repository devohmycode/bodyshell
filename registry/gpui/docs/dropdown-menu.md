# Drop-down menu

A menu opened from a button: items with an icon, a tick or their keys, separators, items that cannot be chosen. The arrows move in it, Enter chooses, Escape closes it; the focus stays on the button.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/dropdown-menu.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/dropdown_menu.rs`
- `src/controls/popup.rs`
- `mod dropdown_menu;` in `src/controls.rs`
- `pub use dropdown_menu::menu_button;` in `src/controls.rs`
- `mod popup;` in `src/controls.rs`
- `pub use popup::Choice;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 256:

```rust
let items = vec![
    Choice::new(tr("Duplicate")).icon(L::Copy).shortcut("Ctrl+D"),
    Choice::new(tr("Rename")).icon(L::Pencil).shortcut("F2"),
    Choice::separator(),
    Choice::new(tr("Show hidden files")).checked(demo.hidden_shown),
    Choice::new(tr("Export")).icon(L::Download).disabled(true),
];
let menu = controls::menu_button(
    "demo-menu",
    p,
    tr("More actions"),
    items,
    choose(cx, |this, i| {
        if i == 3 {
            this.demo.hidden_shown = !this.demo.hidden_shown;
        }
        if let Some(Some(item)) = MENU_LABELS.get(i) {
            this.demo.last_action = tr_with("Menu: {item}", &[("item", &tr(item))]).into();
        }
    }),
    cx,
);
page.push(controls::card(p, L::Menu, tr("Dropdown menu"), Some(tr("Items with their keys, a separator, a ticked item and one that cannot be chosen")), menu));
```
