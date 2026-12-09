# Markdown

A little Markdown drawn on the palette: headings, paragraphs, numbered, bulleted and task lists, quotes, code blocks and rules, with bold and code within a line (`markdown::render`, `markdown::line`).

## Installing

```bash
npx create-bodyshell add markdown                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/markdown.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/ai/markdown.rs`
- the components it uses: [agent-look](agent-look.md)
- `pub mod markdown;` in `src/ai/mod.rs`

## Example

From `src/pages/chat.rs`, line 138:

```rust
copyable("answer", markdown::render(p, tr(REPLY)).into_any_element(), tr(REPLY)),
```
