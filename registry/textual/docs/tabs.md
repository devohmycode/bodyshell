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
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- tabs */
  TabView {
      height: auto;
      margin-bottom: 1;
  }

  TabView Tab {
      color: $text-muted;
      &.-active {
          color: $accent;
          text-style: bold;
      }
  }

  TabView Tabs:focus Tab.-active {
      color: $block-cursor-foreground;
      background: $block-cursor-background;
      text-style: $block-cursor-text-style;
  }

  TabView Underline > .underline--bar {
      color: $accent;
      background: $border-blurred;
  }

  TabView:nocolor Tab.-active {
      text-style: bold underline;
  }

  TabView TabPane {
      height: auto;
      padding: 1 0 0 0;
  }

  App.-ascii {
      TabView Underline {
          display: none;
      }
      TabView Tabs {
          height: 1;
      }
      TabView Tab.-active {
          text-style: bold underline;
      }
  }
  ```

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
