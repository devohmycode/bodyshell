"""The base components of docs/tui-shell.md, styled by `components.tcss` on the palette's theme.

| Component | Class |
| --- | --- |
| selectable list | `SelectList` |
| table | `Table` |
| text field | `TextField` |
| checkbox | `CheckBox` |
| tabs | `TabView` with `TabPane` children |
| dialog with a confirmation | `ConfirmDialog` (a screen), and its `ActionButton` |
| progress bar | `ProgressBar` |
| spinner | `Spinner` |
| notification | `toast(widget, message)` |

The Appearance page adds two controls for settings: `Choice` (radio buttons in a row) and `Dropdown`.
"""

from pathlib import Path

from .dialog import ActionButton, ConfirmDialog
from .fields import CheckBox, Choice, Dropdown, TextField
from .lists import SelectList, Table
from .progress import ProgressBar, Spinner
from .tabs import TabPane, TabView, toast

STYLESHEET = Path(__file__).with_name("components.tcss")
"""The components' styles, which the app loads after its own."""

__all__ = [
    "STYLESHEET",
    "ActionButton",
    "CheckBox",
    "Choice",
    "ConfirmDialog",
    "Dropdown",
    "ProgressBar",
    "SelectList",
    "Spinner",
    "TabPane",
    "TabView",
    "Table",
    "TextField",
    "toast",
]
