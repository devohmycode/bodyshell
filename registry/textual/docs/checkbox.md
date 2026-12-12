# Checkbox

A checkbox, `[✓] Send me a summary every week` (`[x]` in ASCII): CheckBox keeps whether it is ticked, Enter, Space or a click ticks and unticks it (Changed).

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/checkbox.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/checkbox.py`
- 1 text in `src/{snake}/locales/en.toml`
- 1 text in `src/{snake}/locales/fr.toml`
- `from .checkbox import CheckBox` in `src/{snake}/components/__init__.py`
- `"CheckBox",` in `src/{snake}/components/__init__.py`
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- checkbox */
  CheckBox {
      width: auto;
      height: 1;
      margin-bottom: 1;
  }

  CheckBox > .checkbox--box {
      color: $accent;
      text-style: bold;
  }

  CheckBox > .checkbox--label {
      color: $text;
  }

  CheckBox:focus > .checkbox--label {
      color: $block-cursor-foreground;
      background: $block-cursor-background;
      text-style: $block-cursor-text-style;
  }
  ```

## Example

From `src/bodyshell/pages/components.py`, line 66:

```python
yield CheckBox(t("gallery.checkbox_label"), id="gallery-checkbox")
```
