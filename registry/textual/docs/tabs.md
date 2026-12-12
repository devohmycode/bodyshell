# Tabs

Panes behind a row of tabs (TabView with TabPane children, on Textual's TabbedContent): with the focus on the tabs, ← → open the tab before or after; the open one stands out, the others are muted.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/tabs.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/tabs.py`
- 1 text in `src/{snake}/locales/en.toml`
- 1 text in `src/{snake}/locales/fr.toml`
- `from .tabs import TabPane, TabView` in `src/{snake}/components/__init__.py`
- `"TabPane",` in `src/{snake}/components/__init__.py`
- `"TabView",` in `src/{snake}/components/__init__.py`
- `/* ---------------------------------------------------------------- tabs */` in `src/{snake}/components/components.tcss`
- `TabView {` in `src/{snake}/components/components.tcss`
- `height: auto;` in `src/{snake}/components/components.tcss`
- `margin-bottom: 1;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `TabView Tab {` in `src/{snake}/components/components.tcss`
- `color: $text-muted;` in `src/{snake}/components/components.tcss`
- `&.-active {` in `src/{snake}/components/components.tcss`
- `color: $accent;` in `src/{snake}/components/components.tcss`
- `text-style: bold;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `TabView Tabs:focus Tab.-active {` in `src/{snake}/components/components.tcss`
- `color: $block-cursor-foreground;` in `src/{snake}/components/components.tcss`
- `background: $block-cursor-background;` in `src/{snake}/components/components.tcss`
- `text-style: $block-cursor-text-style;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `TabView Underline > .underline--bar {` in `src/{snake}/components/components.tcss`
- `color: $accent;` in `src/{snake}/components/components.tcss`
- `background: $border-blurred;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `TabView:nocolor Tab.-active {` in `src/{snake}/components/components.tcss`
- `text-style: bold underline;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `TabView TabPane {` in `src/{snake}/components/components.tcss`
- `height: auto;` in `src/{snake}/components/components.tcss`
- `padding: 1 0 0 0;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `App.-ascii {` in `src/{snake}/components/components.tcss`
- `TabView Underline {` in `src/{snake}/components/components.tcss`
- `display: none;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `TabView Tabs {` in `src/{snake}/components/components.tcss`
- `height: 1;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `TabView Tab.-active {` in `src/{snake}/components/components.tcss`
- `text-style: bold underline;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`

## Example

From `src/bodyshell/pages/components.py`, line 71:

```python
with TabView(id="gallery-tabs"):
    with TabPane(t("gallery.tab_general"), id="tab-general"):
        yield text(t("gallery.tab_general_body"))
    with TabPane(t("gallery.tab_files"), id="tab-files"):
        yield text(t("gallery.tab_files_body"))
    with TabPane(t("gallery.tab_help"), id="tab-help"):
        yield text(t("gallery.tab_help_body"))
```
