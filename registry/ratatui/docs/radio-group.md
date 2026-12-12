# Radio group

Radio buttons on one row, `( ) System   (•) Dark   ( ) Light` (radio): ← → choose the option before or after, Enter and Space the next one.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/radio-group.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/radio.rs`
- `pub mod radio;` in `src/components/mod.rs`

## Example

From `src/pages/appearance.rs`, line 56:

```rust
let themes: Vec<&str> = ThemePref::ALL.iter().map(|p| p.label()).collect();
let (line, places) = radio(&themes, index_of(&ThemePref::ALL, &app.settings.theme), app.focused(0), t, gap);
let hint = tr("Light or dark colours; System follows the terminal's own background.");
let origin = setting(&mut doc, t, width, lw, labels[0], app.focused(0), Some(0), (line.width() as u16, 1), Some(hint), move |a, b| line.render(a, b));
doc.targets(origin, places.into_iter().enumerate().map(|(i, (s, e))| (Rect::new(s, 0, e - s, 1), i)));
```
