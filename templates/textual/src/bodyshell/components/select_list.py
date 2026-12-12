"""A selectable list."""

from __future__ import annotations

from typing import ClassVar

from textual.binding import Binding, BindingType
from textual.widgets import OptionList

from .hints import Hints


class SelectList(OptionList):
    """A list of rows with one highlighted: ↑ ↓ (or k j) move, Enter or Space picks the row (`OptionSelected`)."""

    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("k", "cursor_up", show=False),
        Binding("j", "cursor_down", show=False),
        Binding("space", "select", show=False),
    ]
    HINTS: ClassVar[Hints] = (("updown", "hint.move"), ("enter", "hint.pick"))
