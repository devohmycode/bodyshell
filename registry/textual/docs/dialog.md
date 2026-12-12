# Confirmation dialog

A confirmation dialog over the app (ConfirmDialog, a modal screen), with a title, a message and two buttons: ← → or Tab choose a button, Enter answers, Esc cancels; it starts on the answer that changes nothing.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/dialog.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/dialog.py`
- the components it uses: [button](button.md)
- `from .dialog import ConfirmDialog` in `src/{snake}/components/__init__.py`
- `"ConfirmDialog",` in `src/{snake}/components/__init__.py`
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- confirmation dialog */
  ConfirmDialog {
      align: center middle;
      background: $background 60%;
      &:ansi {
          background: transparent;
      }
  }

  .dialog {
      width: 52;
      max-width: 100%;
      height: auto;
      border: solid $accent;
      background: $surface;
      padding: 1 2;
  }

  .dialog-title {
      text-style: bold;
      margin-bottom: 1;
  }

  .dialog-message {
      margin-bottom: 1;
  }

  .dialog-buttons {
      height: auto;
      align-horizontal: right;
      & > ActionButton {
          margin-left: 2;
      }
  }

  App.-ascii .dialog {
      border: ascii $border;
  }
  ```

## Example

From `src/bodyshell/pages/components.py`, line 125:

```python
dialog = ConfirmDialog(
    t("gallery.dialog_title"),
    t("gallery.dialog_message"),
    confirm=t("gallery.dialog_confirm"),
    cancel=t("gallery.dialog_cancel"),
)
self.app.push_screen(dialog, answered)
```
