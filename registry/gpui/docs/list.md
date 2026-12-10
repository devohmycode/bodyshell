# List

A list of rows, one or several selected in the accent: the arrows, Page Up and Page Down, Home, End and the first letters move in it, Ctrl and Shift add to the selection, Enter or a double press opens a row.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/list.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/list.rs`
- `mod list;` in `src/controls.rs`
- `pub use list::{ListSelection, list};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 207:

```rust
let fruits: Vec<SharedString> = FRUITS.iter().map(|f| SharedString::from(tr(f))).collect();
let picked = demo.list.selected.iter().filter_map(|&i| FRUITS.get(i)).map(|f| tr(f)).collect::<Vec<_>>().join(", ");
let list_change = {
    let shell = cx.entity().downgrade();
    move |sel: controls::ListSelection, _: &mut Window, cx: &mut App| {
        let _ = shell.update(cx, |this, cx| {
            this.demo.list = sel;
            cx.notify();
        });
    }
};
let list_open = |i: usize, _: &mut Window, cx: &mut App| controls::toast(Toast::new(Severity::Info, tr_with("Opened: {item}", &[("item", &tr(FRUITS[i]))])), cx);
let list = controls::list("demo-list", p, tr("Fruits"), fruits, &demo.list, list_change, list_open, window, cx);
page.push(
    controls::panel(p)
        .child(list)
        .child(div().text_xs().text_color(p.text_secondary).child(tr_with("Selected: {items}. Ctrl and Shift add to it; Enter or a double click opens a row.", &[("items", &picked)])))
        .into_any_element(),
);
```
