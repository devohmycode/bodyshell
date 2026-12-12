# Selectable list

A selectable list in a box (SelectList): ↑ ↓ (k j), Home and End move the selected row, which stays in view, in the accent while the list has the focus.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/list.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/list.rs`
- `pub mod list;` in `src/components/mod.rs`

## Example

From `src/pages/components.rs`, line 97:

```rust
let w = width.min(32);
let focused = app.focused(0);
let items: Vec<String> = FOLDERS.map(|f| tr(f).to_string()).to_vec();
let picked = match g.picked {
    Some(i) => Line::styled(tr_with("Picked: {folder}", &[("folder", &tr(FOLDERS[i]))]), t.text()),
    None => Line::styled(tr("Nothing picked yet."), t.muted()),
};
let h = g.list.height();
doc.push(h + 1, Some(0), move |a, b| {
    g.list.render(Rect { width: w, height: h, ..a }, b, t, focused, tr("Folders"), &items);
    picked.render(Rect::new(a.x, a.y + h, a.width, 1), b);
});
doc.targets((0, 0), g.list.rows(w));
```
