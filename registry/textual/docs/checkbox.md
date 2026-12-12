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
- `/* ---------------------------------------------------------------- checkbox */` in `src/{snake}/components/components.tcss`
- `CheckBox {` in `src/{snake}/components/components.tcss`
- `width: auto;` in `src/{snake}/components/components.tcss`
- `height: 1;` in `src/{snake}/components/components.tcss`
- `margin-bottom: 1;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `CheckBox > .checkbox--box {` in `src/{snake}/components/components.tcss`
- `color: $accent;` in `src/{snake}/components/components.tcss`
- `text-style: bold;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `CheckBox > .checkbox--label {` in `src/{snake}/components/components.tcss`
- `color: $text;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `CheckBox:focus > .checkbox--label {` in `src/{snake}/components/components.tcss`
- `color: $block-cursor-foreground;` in `src/{snake}/components/components.tcss`
- `background: $block-cursor-background;` in `src/{snake}/components/components.tcss`
- `text-style: $block-cursor-text-style;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`

## Example

From `src/bodyshell/pages/components.py`, line 66:

```python
yield CheckBox(t("gallery.checkbox_label"), id="gallery-checkbox")
```
