# Spinner

A spinner beside a label, `⠋ Working…` (`| Working...` in ASCII), one frame every tenth of a second while it turns (Spinner): Enter or Space starts and stops it.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/spinner.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/spinner.rs`
- `pub mod spinner;` in `src/components/mod.rs`

## Example

From `src/pages/components.rs`, line 174:

```rust
let label = if g.spinner.turning() { format!("{}{}", tr("Working"), t.sym.ellipsis) } else { tr("Stopped").to_string() };
let line = g.spinner.line(app.now, &label, app.focused(7), t);
doc.push(1, Some(7), move |a, b| line.render(a, b));
```
