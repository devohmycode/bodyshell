# Toast

A notification: a toast at the bottom right of the content (Toast), in the colour of its kind, that goes away by itself after three seconds.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/toast.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/toast.rs`
- `pub mod toast;` in `src/components/mod.rs`

## Example

From `src/app.rs`, line 227:

```rust
pub fn notify(&mut self, text: impl Into<String>, kind: Kind) {
    self.toast = Some(Toast::new(text, kind, self.now));
}
```
