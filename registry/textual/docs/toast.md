# Toast

A notification: toast(widget, message) shows Textual's toast in the corner of the screen, with a border in the colour of its kind, and it goes away by itself after four seconds.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/toast.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/notification.py`
- `from .notification import toast` in `src/{snake}/components/__init__.py`
- `"toast",` in `src/{snake}/components/__init__.py`
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- notification */
  Toast {
      background: $surface;
      color: $text;
      border-left: outer $accent;
      &.-warning {
          border-left: outer $warning;
      }
      &.-error {
          border-left: outer $danger;
      }
  }

  Toast > .toast--title {
      text-style: bold;
  }

  App.-ascii Toast {
      border-left: ascii $accent;
      &.-warning {
          border-left: ascii $warning;
      }
      &.-error {
          border-left: ascii $danger;
      }
  }
  ```

## Example

From `src/bodyshell/pages/components.py`, line 165:

```python
toast(self, t("gallery.toast_message"), title=t("gallery.toast_title"))
```
