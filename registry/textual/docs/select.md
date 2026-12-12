# Dropdown list

A dropdown list, `[ English  ▾ ]` (Dropdown): ← → choose the value before or after, Enter or Space opens the list under it, where ↑ ↓ move, Enter chooses and Esc closes (Changed).

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/select.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/dropdown.py`
- 4 texts in `src/{snake}/locales/en.toml`
- 4 texts in `src/{snake}/locales/fr.toml`
- `from .dropdown import Dropdown` in `src/{snake}/components/__init__.py`
- `"Dropdown",` in `src/{snake}/components/__init__.py`
- `/* ---------------------------------------------------------------- dropdown */` in `src/{snake}/components/components.tcss`
- `Dropdown {` in `src/{snake}/components/components.tcss`
- `width: auto;` in `src/{snake}/components/components.tcss`
- `height: auto;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `Dropdown > DropdownValue {` in `src/{snake}/components/components.tcss`
- `width: auto;` in `src/{snake}/components/components.tcss`
- `color: $text;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `Dropdown:focus > DropdownValue {` in `src/{snake}/components/components.tcss`
- `color: $block-cursor-foreground;` in `src/{snake}/components/components.tcss`
- `background: $block-cursor-background;` in `src/{snake}/components/components.tcss`
- `text-style: $block-cursor-text-style;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `Dropdown > DropdownList {` in `src/{snake}/components/components.tcss`
- `display: none;` in `src/{snake}/components/components.tcss`
- `overlay: screen;` in `src/{snake}/components/components.tcss`
- `constrain: none inside;` in `src/{snake}/components/components.tcss`
- `width: auto;` in `src/{snake}/components/components.tcss`
- `min-width: 20;` in `src/{snake}/components/components.tcss`
- `max-height: 8;` in `src/{snake}/components/components.tcss`
- `border: solid $border;` in `src/{snake}/components/components.tcss`
- `background: $surface;` in `src/{snake}/components/components.tcss`
- `padding: 0;` in `src/{snake}/components/components.tcss`
- `&:focus {` in `src/{snake}/components/components.tcss`
- `background-tint: $background 0%;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `Dropdown.-expanded > DropdownList {` in `src/{snake}/components/components.tcss`
- `display: block;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `App.-ascii Dropdown > DropdownList {` in `src/{snake}/components/components.tcss`
- `border: ascii $border;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`

## Example

From `src/bodyshell/pages/appearance.py`, line 46:

```python
Dropdown(
    [("system", t("language.system")), ("en", LANGUAGE_NAMES["en"]), ("fr", LANGUAGE_NAMES["fr"])],
    settings.language,
    id="language",
),
```
