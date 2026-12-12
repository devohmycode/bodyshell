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
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- dropdown */
  Dropdown {
      width: auto;
      height: auto;
  }

  Dropdown > DropdownValue {
      width: auto;
      color: $text;
  }

  Dropdown:focus > DropdownValue {
      color: $block-cursor-foreground;
      background: $block-cursor-background;
      text-style: $block-cursor-text-style;
  }

  Dropdown > DropdownList {
      display: none;
      overlay: screen;
      constrain: none inside;
      width: auto;
      min-width: 20;
      max-height: 8;
      border: solid $border;
      background: $surface;
      padding: 0;
      &:focus {
          background-tint: $background 0%;
      }
  }

  Dropdown.-expanded > DropdownList {
      display: block;
  }

  App.-ascii Dropdown > DropdownList {
      border: ascii $border;
  }
  ```

## Example

From `src/bodyshell/pages/appearance.py`, line 46:

```python
Dropdown(
    [("system", t("language.system")), ("en", LANGUAGE_NAMES["en"]), ("fr", LANGUAGE_NAMES["fr"])],
    settings.language,
    id="language",
),
```
