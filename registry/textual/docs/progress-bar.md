# Progress bar

A progress bar, `████████░░░░  60%` (`[#####-----]  60%` in ASCII), with its value (ProgressBar): set progress from 0.0 to 1.0.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/progress-bar.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/progress_bar.py`
- `from .progress_bar import ProgressBar` in `src/{snake}/components/__init__.py`
- `"ProgressBar",` in `src/{snake}/components/__init__.py`
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- progress bar */
  ProgressBar {
      width: 1fr;
      height: 1;
  }

  ProgressBar > .progress--full {
      color: $accent;
  }

  ProgressBar > .progress--empty {
      color: $text-muted;
  }

  ProgressBar > .progress--label {
      color: $text;
  }
  ```

## Example

From `src/bodyshell/pages/components.py`, line 86:

```python
yield ProgressBar(id="gallery-progress")
```
