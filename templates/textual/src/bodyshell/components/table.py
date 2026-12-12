"""A table with a row cursor."""

from __future__ import annotations

from typing import ClassVar

from textual.binding import Binding, BindingType
from textual.widgets import DataTable

from .hints import Hints


class Table(DataTable[str]):
    """A table with a row cursor: ↑ ↓ (or k j) move, ← → scroll a wide table, Enter picks the row (`RowSelected`)."""

    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("k", "cursor_up", show=False),
        Binding("j", "cursor_down", show=False),
    ]
    HINTS: ClassVar[Hints] = (("updown", "hint.move"), ("enter", "hint.pick"))

    def __init__(self, *, id: str | None = None, classes: str | None = None) -> None:
        super().__init__(id=id, classes=classes, cursor_type="row", zebra_stripes=False)
