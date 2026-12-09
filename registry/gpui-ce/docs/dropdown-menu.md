# Drop-down menu

A menu opened from a button: icons, keys, a ticked item, a disabled one and lines; the arrows move, Enter chooses, Escape closes (`dropdown_menu`, `menu_button`).

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/dropdown-menu.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/context_menu.rs`
- `src/controls/dropdown_menu.rs`
- `src/controls/popup.rs`
- 4 texts in `locales/fr.toml`
- `mod context_menu;` in `src/controls.rs`
- `pub use context_menu::{ContextMenuExt, MenuItem, close_context_menu, context_menu_layer, edit_menu, open_context_menu};` in `src/controls.rs`
- `mod dropdown_menu;` in `src/controls.rs`
- `pub use dropdown_menu::{Choice, dropdown_menu, menu_button};` in `src/controls.rs`
- `mod popup;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 202:

```rust
let toggle_wrap: MenuRun = Rc::new(act(cx, |this, _| this.demo.wrap = !this.demo.wrap));
let menu_item = |label: &'static str| -> MenuRun { Rc::new(act(cx, move |this, _| this.demo.last_action = tr_with("Menu: {item}", &[("item", &tr(label))]).into())) };
let (duplicate, rename, delete) = (menu_item(tr_key("Duplicate")), menu_item(tr_key("Rename")), menu_item(tr_key("Delete")));
let actions = controls::dropdown_menu(
    "demo-actions",
    p,
    tr("Actions"),
    vec![
        MenuItem::new(tr("Duplicate"), move |w, cx| duplicate(w, cx)).icon(L::Copy).keys("Ctrl+D"),
        MenuItem::new(tr("Rename"), move |w, cx| rename(w, cx)).icon(L::Pencil).keys("F2"),
        MenuItem::separator(),
        MenuItem::new(tr("Wrap lines"), move |w, cx| toggle_wrap(w, cx)).checked(wrap),
        MenuItem::new(tr("Export"), |_, _| {}).icon(L::Download).disabled(true),
        MenuItem::separator(),
        MenuItem::new(tr("Delete"), move |w, cx| delete(w, cx)).icon(L::Trash).danger(),
    ],
    cx,
);
let more = controls::menu_button(
    "demo-menu",
    p,
    tr("More actions"),
    vec![Choice::new(tr(MENU_LABELS[0])).icon(L::Copy), Choice::new(tr(MENU_LABELS[1])).icon(L::Pencil), Choice::new(tr(MENU_LABELS[2])).icon(L::Download)],
    pick(cx, |this, i: usize| this.demo.last_action = tr_with("Menu: {item}", &[("item", &tr(MENU_LABELS[i.min(2)]))]).into()),
    cx,
);
let menus = controls::panel(p).child(h_flex().flex_wrap().gap_2().child(actions).child(more));
```
