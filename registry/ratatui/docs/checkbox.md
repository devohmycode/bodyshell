# Checkbox

A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII): Checkbox keeps whether it is ticked, Enter or Space ticks and unticks it.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/checkbox.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/checkbox.rs`
- `pub mod checkbox;` in `src/components/mod.rs`

## Example

From `src/pages/components.rs`, line 134:

```rust
let line = g.check.line(tr("Send me a weekly summary"), app.focused(3), t);
doc.push(1, Some(3), move |a, b| line.render(a, b));
```
