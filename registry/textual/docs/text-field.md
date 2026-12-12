# Text field

A one-line text field in a box (TextField, on Textual's Input), with a placeholder while it is empty: every printable key goes into it, q and the digits too, and Enter submits it.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/text-field.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/text_field.py`
- 1 text in `src/{snake}/locales/en.toml`
- 1 text in `src/{snake}/locales/fr.toml`
- `from .text_field import TextField` in `src/{snake}/components/__init__.py`
- `"TextField",` in `src/{snake}/components/__init__.py`
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- text field */
  TextField {
      border: solid $border-blurred;
      background: $background;
      padding: 0 1;
      &:focus {
          border: solid $border;
          background-tint: $background 0%;
      }
      & > .input--placeholder {
          color: $text-muted;
      }
  }

  App.-ascii TextField {
      border: ascii $border-blurred;
      &:focus {
          border: ascii $border;
      }
  }
  ```

## Example

From `src/bodyshell/pages/components.py`, line 60:

```python
yield TextField(placeholder=t("gallery.field_placeholder"), id="gallery-field")
```
