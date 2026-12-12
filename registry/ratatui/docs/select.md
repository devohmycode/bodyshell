# Dropdown list

A dropdown list, `[ English  ▾ ]` (Select): ← → choose the value before or after, Enter opens the list under it, where ↑ ↓ move, Enter chooses and Esc closes.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/select.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/select.rs`
- `pub mod select;` in `src/components/mod.rs`

## Example

From `src/pages/appearance.rs`, line 67:

```rust
let select = Select { open: app.appearance.select.open && app.focused(1), cursor: app.appearance.select.cursor };
let rows = select.height(options.len());
let focused = app.focused(1);
let hint = tr("System follows the language of the device (LANG). Texts change at once.");
let shown = options[selected].clone();
let count = options.len();
let origin = setting(&mut doc, t, width, lw, labels[1], focused, Some(1), (SELECT_W, rows), Some(hint), move |a, b| {
    select.render(a, b, t, focused, &options, &shown, SELECT_W);
});
let open = rows > 1;
let mut targets = vec![(Rect::new(0, 0, SELECT_W, 1), 0)];
if open {
    targets.extend((0..count).map(|i| (Rect::new(0, 1 + i as u16, SELECT_W, 1), i + 1)));
}
doc.targets(origin, targets);
```
