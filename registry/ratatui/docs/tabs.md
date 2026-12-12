# Tabs

A row of tabs (TabBar): ← → (h l) open the tab before or after; the open one stands out, the others are muted.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/tabs.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/tabs.rs`
- `pub mod tabs;` in `src/components/mod.rs`

## Example

From `src/pages/components.rs`, line 140:

```rust
let titles: Vec<String> = TABS.map(|s| tr(s).to_string()).to_vec();
let places = TabBar::places(&titles);
let open = Line::styled(tr_with("The {tab} tab is open.", &[("tab", &titles[g.tabs.selected])]), t.text());
let focused = app.focused(4);
doc.push(2, Some(4), move |a, b| {
    g.tabs.render(Rect { height: 1, ..a }, b, t, focused, &titles);
    open.render(Rect::new(a.x + 1, a.y + 1, a.width.saturating_sub(1), 1), b);
});
doc.targets((0, 0), places);
```
