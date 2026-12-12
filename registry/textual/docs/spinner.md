# Spinner

A spinner beside a label, `⠋ Working` (`| Working` in ASCII), one frame every tenth of a second while spinning is true (Spinner).

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/spinner.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/spinner.py`
- `from .spinner import Spinner` in `src/{snake}/components/__init__.py`
- `"Spinner",` in `src/{snake}/components/__init__.py`
- `/* ---------------------------------------------------------------- spinner */` in `src/{snake}/components/components.tcss`
- `Spinner {` in `src/{snake}/components/components.tcss`
- `width: auto;` in `src/{snake}/components/components.tcss`
- `height: 1;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `Spinner > .spinner--frame {` in `src/{snake}/components/components.tcss`
- `color: $accent;` in `src/{snake}/components/components.tcss`
- `text-style: bold;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`

## Example

From `src/bodyshell/pages/components.py`, line 92:

```python
yield Spinner(t("gallery.spinner_label"), id="gallery-spinner")
```
