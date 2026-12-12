# Selectable list

A selectable list in a box (SelectList, on Textual's OptionList): ↑ ↓ (k j) move the highlighted row, Enter or Space picks it (OptionSelected); the row is in the accent while the list has the focus.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/list.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/select_list.py`
- 2 texts in `src/{snake}/locales/en.toml`
- 2 texts in `src/{snake}/locales/fr.toml`
- `from .select_list import SelectList` in `src/{snake}/components/__init__.py`
- `"SelectList",` in `src/{snake}/components/__init__.py`
- `/* ---------------------------------------------------------------- selectable list */` in `src/{snake}/components/components.tcss`
- `SelectList {` in `src/{snake}/components/components.tcss`
- `height: auto;` in `src/{snake}/components/components.tcss`
- `max-height: 9;` in `src/{snake}/components/components.tcss`
- `border: solid $border-blurred;` in `src/{snake}/components/components.tcss`
- `background: $background;` in `src/{snake}/components/components.tcss`
- `padding: 0;` in `src/{snake}/components/components.tcss`
- `margin-bottom: 1;` in `src/{snake}/components/components.tcss`
- `&:focus {` in `src/{snake}/components/components.tcss`
- `border: solid $border;` in `src/{snake}/components/components.tcss`
- `background-tint: $background 0%;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `App.-ascii SelectList {` in `src/{snake}/components/components.tcss`
- `border: ascii $border-blurred;` in `src/{snake}/components/components.tcss`
- `&:focus {` in `src/{snake}/components/components.tcss`
- `border: ascii $border;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`

## Example

From `src/bodyshell/pages/components.py`, line 51:

```python
yield SelectList(*[Option(Content(t(key)), id=key) for key in ITEMS], id="gallery-list")
```
