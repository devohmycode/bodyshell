"""The base components of docs/tui-shell.md, one module each, styled by `components.tcss` on the palette's theme.

Each draws with the symbols of the app it belongs to (`symbols.symbols_of`) and tells the status bar the keys it
answers (`HINTS`, the keys of their texts in the catalogue). The README lists them, with the class of each.
"""

from pathlib import Path

# The components, one module each.
# @bodyshell:if component:button
from .button import ActionButton
# @bodyshell:end
# @bodyshell:if component:checkbox
from .checkbox import CheckBox
# @bodyshell:end
# @bodyshell:if component:radio-group
from .choice import Choice
# @bodyshell:end
# @bodyshell:if component:dialog
from .dialog import ConfirmDialog
# @bodyshell:end
# @bodyshell:if component:select
from .dropdown import Dropdown
# @bodyshell:end
# @bodyshell:if component:toast
from .notification import toast
# @bodyshell:end
# @bodyshell:if component:progress-bar
from .progress_bar import ProgressBar
# @bodyshell:end
# @bodyshell:if component:list
from .select_list import SelectList
# @bodyshell:end
# @bodyshell:if component:spinner
from .spinner import Spinner
# @bodyshell:end
# @bodyshell:if component:table
from .table import Table
# @bodyshell:end
# @bodyshell:if component:tabs
from .tabs import TabPane, TabView
# @bodyshell:end
# @bodyshell:if component:text-field
from .text_field import TextField
# @bodyshell:end

STYLESHEET = Path(__file__).with_name("components.tcss")
"""The components' styles, which the app loads after its own."""

__all__ = [
    "STYLESHEET",
    # @bodyshell:if component:button
    "ActionButton",
    # @bodyshell:end
    # @bodyshell:if component:checkbox
    "CheckBox",
    # @bodyshell:end
    # @bodyshell:if component:radio-group
    "Choice",
    # @bodyshell:end
    # @bodyshell:if component:dialog
    "ConfirmDialog",
    # @bodyshell:end
    # @bodyshell:if component:select
    "Dropdown",
    # @bodyshell:end
    # @bodyshell:if component:progress-bar
    "ProgressBar",
    # @bodyshell:end
    # @bodyshell:if component:list
    "SelectList",
    # @bodyshell:end
    # @bodyshell:if component:spinner
    "Spinner",
    # @bodyshell:end
    # @bodyshell:if component:tabs
    "TabPane",
    "TabView",
    # @bodyshell:end
    # @bodyshell:if component:table
    "Table",
    # @bodyshell:end
    # @bodyshell:if component:text-field
    "TextField",
    # @bodyshell:end
    # @bodyshell:if component:toast
    "toast",
    # @bodyshell:end
]
