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
- `/* ---------------------------------------------------------------- confirmation dialog */` in `src/{snake}/components/components.tcss`
- `ConfirmDialog {` in `src/{snake}/components/components.tcss`
- `align: center middle;` in `src/{snake}/components/components.tcss`
- `background: $background 60%;` in `src/{snake}/components/components.tcss`
- `&:ansi {` in `src/{snake}/components/components.tcss`
- `background: transparent;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `.dialog {` in `src/{snake}/components/components.tcss`
- `width: 52;` in `src/{snake}/components/components.tcss`
- `max-width: 100%;` in `src/{snake}/components/components.tcss`
- `height: auto;` in `src/{snake}/components/components.tcss`
- `border: solid $accent;` in `src/{snake}/components/components.tcss`
- `background: $surface;` in `src/{snake}/components/components.tcss`
- `padding: 1 2;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `.dialog-title {` in `src/{snake}/components/components.tcss`
- `text-style: bold;` in `src/{snake}/components/components.tcss`
- `margin-bottom: 1;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `.dialog-message {` in `src/{snake}/components/components.tcss`
- `margin-bottom: 1;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `.dialog-buttons {` in `src/{snake}/components/components.tcss`
- `height: auto;` in `src/{snake}/components/components.tcss`
- `align-horizontal: right;` in `src/{snake}/components/components.tcss`
- `& > ActionButton {` in `src/{snake}/components/components.tcss`
- `margin-left: 2;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `App.-ascii .dialog {` in `src/{snake}/components/components.tcss`
- `border: ascii $border;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`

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
