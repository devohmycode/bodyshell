# Button

A button, `[ Restore the defaults ]`, in the focus style while it has the focus (button): Enter or Space presses it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/button.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/button.rs`
- `pub mod button;` in `src/components/mod.rs`

## Example

From `src/pages/appearance.rs`, line 112:

```rust
let line = button(tr("Restore the defaults"), app.focused(3), t);
let w = line.width() as u16;
doc.push(1, Some(3), move |a, b| line.render(a, b));
doc.targets((0, 0), [(Rect::new(0, 0, w, 1), 0)]);
```
