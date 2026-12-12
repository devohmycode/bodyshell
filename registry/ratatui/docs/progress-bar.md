# Progress bar

A progress bar, `████████░░░░  50%` (`########----` in ASCII), with its value (Progress): ← → change it by a tenth, Enter fills it little by little, or stops it.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/progress-bar.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/progress.rs`
- `pub mod progress;` in `src/components/mod.rs`

## Example

From `src/pages/components.rs`, line 168:

```rust
let line = g.progress.line(width.min(40), app.focused(6), t);
doc.push(1, Some(6), move |a, b| line.render(a, b));
```
