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
- `/* ---------------------------------------------------------------- button */` in `src/{snake}/components/components.tcss`
- `ActionButton {` in `src/{snake}/components/components.tcss`
- `width: auto;` in `src/{snake}/components/components.tcss`
- `min-width: 0;` in `src/{snake}/components/components.tcss`
- `height: 1;` in `src/{snake}/components/components.tcss`
- `padding: 0;` in `src/{snake}/components/components.tcss`
- `border: none;` in `src/{snake}/components/components.tcss`
- `background: transparent;` in `src/{snake}/components/components.tcss`
- `color: $accent;` in `src/{snake}/components/components.tcss`
- `text-style: bold;` in `src/{snake}/components/components.tcss`
- `&.-error {` in `src/{snake}/components/components.tcss`
- `color: $danger;` in `src/{snake}/components/components.tcss`
- `background: transparent;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `&.-primary {` in `src/{snake}/components/components.tcss`
- `color: $accent;` in `src/{snake}/components/components.tcss`
- `background: transparent;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `&:hover {` in `src/{snake}/components/components.tcss`
- `background: $surface;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `&:focus, &.-error:focus, &.-primary:focus {` in `src/{snake}/components/components.tcss`
- `color: $block-cursor-foreground;` in `src/{snake}/components/components.tcss`
- `background: $block-cursor-background;` in `src/{snake}/components/components.tcss`
- `text-style: $block-cursor-text-style;` in `src/{snake}/components/components.tcss`
- `background-tint: $background 0%;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`

## Example

From `src/bodyshell/pages/appearance.py`, line 76:

```python
yield ActionButton(t("appearance.restore"), id="restore")
```
