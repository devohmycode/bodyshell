# Radio group

Radio buttons on one row, `( ) System   (•) Dark   ( ) Light` (Choice): ← → choose the option before or after, Enter and Space the next one, a click the one under it (Changed).

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/radio-group.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/choice.py`
- 2 texts in `src/{snake}/locales/en.toml`
- 2 texts in `src/{snake}/locales/fr.toml`
- `from .choice import Choice` in `src/{snake}/components/__init__.py`
- `"Choice",` in `src/{snake}/components/__init__.py`
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- radio buttons */
  Choice {
      width: auto;
      height: 1;
  }

  Choice > .choice--option {
      color: $text;
  }

  Choice > .choice--selected {
      color: $accent;
      text-style: bold;
  }

  Choice:focus > .choice--selected {
      color: $block-cursor-foreground;
      background: $block-cursor-background;
      text-style: $block-cursor-text-style;
  }
  ```

## Example

From `src/bodyshell/pages/appearance.py`, line 34:

```python
Choice(
    [("system", t("theme.system")), ("dark", t("theme.dark")), ("light", t("theme.light"))],
    settings.theme,
    id="theme",
),
```
