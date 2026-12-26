# Tree

Rows that hold others, opened and closed: one stop of the Tab key, where the arrows, Home, End and the first letters move, Enter chooses and the Menu key opens a row's menu; a list of files is put by folder (`tree`, `TreeRow`, `by_folder`).

## Installing

```bash
npx create-bodyshell add tree                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/tree.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/context_menu.rs`
- `src/controls/tree.rs`
- 4 texts in `locales/fr.toml`
- `mod context_menu;` in `src/controls.rs`
- `pub use context_menu::{ContextMenuExt, MenuItem, close_context_menu, context_menu_layer, edit_menu, open_context_menu};` in `src/controls.rs`
- `mod tree;` in `src/controls.rs`
- `pub use tree::{Filed, TreeRow, by_folder, tree};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 249:

```rust
let rename: MenuRun = Rc::new(press(cx, tr_key("Rename")));
let rows = controls::by_folder(&TREE_FILES, &closed).into_iter().map(|row| {
    let icon = Icon::new(if row.file.is_some() { L::FileText } else { L::Folder }).size(px(14.)).text_color(p.text_secondary);
    let face = h_flex().gap_2().items_center().child(icon).child(div().flex_1().min_w_0().text_sm().child(controls::clipped_inside("name", p, row.name.clone())));
    let (path, folder, rename) = (row.path.clone(), row.path.clone(), rename.clone());
    let menu = move |_: &mut Window, _: &mut App| {
        let rename = rename.clone();
        vec![MenuItem::new(tr("Rename"), move |window, cx| rename(window, cx)).icon(L::Pencil)]
    };
    let (open, chosen, fold) = (!closed.contains(&row.path), file.as_ref() == Some(&row.path), move |this: &mut Shell, _: &mut Context<Shell>| this.demo.fold(&folder));
    let twig = if row.file.is_some() {
        let twig = TreeRow::new(row.path, row.name, face, act(cx, move |this, _| this.demo.file = Some(path.clone()))).chosen(chosen);
        // (the one chosen has a button of its own under it, which Tab reaches after the tree)
        let under = || h_flex().justify_end().px_2().child(controls::button("tree-rename", p, tr("Rename"), press(cx, tr_key("Rename"))));
        if chosen { twig.under(under()) } else { twig }
    } else {
        TreeRow::new(row.path, row.name, face, act(cx, fold.clone())).opens(open, act(cx, fold))
    };
    twig.depth(row.depth).menu(menu)
});
let rows = rows.collect();
let tree = controls::panel(p)
    .child(controls::tree("demo-tree", p, tr("Files"), rows))
    .child(div().text_xs().text_color(p.text_secondary).child(tr("Up and Down move, Right and Left open and close, the Menu key opens the menu of a row.")));
```
