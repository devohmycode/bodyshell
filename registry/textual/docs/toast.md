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
- `/* ---------------------------------------------------------------- notification */` in `src/{snake}/components/components.tcss`
- `Toast {` in `src/{snake}/components/components.tcss`
- `background: $surface;` in `src/{snake}/components/components.tcss`
- `color: $text;` in `src/{snake}/components/components.tcss`
- `border-left: outer $accent;` in `src/{snake}/components/components.tcss`
- `&.-warning {` in `src/{snake}/components/components.tcss`
- `border-left: outer $warning;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `&.-error {` in `src/{snake}/components/components.tcss`
- `border-left: outer $danger;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `Toast > .toast--title {` in `src/{snake}/components/components.tcss`
- `text-style: bold;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `App.-ascii Toast {` in `src/{snake}/components/components.tcss`
- `border-left: ascii $accent;` in `src/{snake}/components/components.tcss`
- `&.-warning {` in `src/{snake}/components/components.tcss`
- `border-left: ascii $warning;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `&.-error {` in `src/{snake}/components/components.tcss`
- `border-left: ascii $danger;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`

## Example

From `src/bodyshell/pages/components.py`, line 165:

```python
toast(self, t("gallery.toast_message"), title=t("gallery.toast_title"))
```
