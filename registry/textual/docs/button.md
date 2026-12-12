# Button

A one-line button, `[ Restore the defaults ]`, in the accent, the danger colour for a dangerous action, and in the focus style while it has the focus (ActionButton): Enter, Space or a click presses it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/button.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/button.py`
- 1 text in `src/{snake}/locales/en.toml`
- 1 text in `src/{snake}/locales/fr.toml`
- `from .button import ActionButton` in `src/{snake}/components/__init__.py`
- `"ActionButton",` in `src/{snake}/components/__init__.py`
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- button */
  ActionButton {
      width: auto;
      min-width: 0;
      height: 1;
      padding: 0;
      border: none;
      background: transparent;
      color: $accent;
      text-style: bold;
      &.-error {
          color: $danger;
          background: transparent;
      }
      &.-primary {
          color: $accent;
          background: transparent;
      }
      &:hover {
          background: $surface;
      }
      &:focus, &.-error:focus, &.-primary:focus {
          color: $block-cursor-foreground;
          background: $block-cursor-background;
          text-style: $block-cursor-text-style;
          background-tint: $background 0%;
      }
  }
  ```

## Example

From `src/bodyshell/pages/appearance.py`, line 76:

```python
yield ActionButton(t("appearance.restore"), id="restore")
```
