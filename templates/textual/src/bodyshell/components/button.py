"""A one-line button."""

from __future__ import annotations

from typing import ClassVar

from textual.binding import Binding, BindingType
from textual.content import Content
from textual.geometry import Size
from textual.widgets import Button

from .hints import Hints


class ActionButton(Button):
    """A one-line button, `[ Restore the defaults ]`. Enter, Space or a click presses it (`Button.Pressed`)."""

    BINDINGS: ClassVar[list[BindingType]] = [Binding("space", "press", show=False)]
    HINTS: ClassVar[Hints] = (("enter", "hint.press"),)

    def __init__(self, label: str, *, variant: str = "default", id: str | None = None, classes: str | None = None) -> None:
        super().__init__(Content(f"[ {label} ]"), variant=variant, id=id, classes=classes, compact=True)  # type: ignore[arg-type]
        # The brackets stand for the button's edges: no room around them. (TCSS refuses `line-pad: 0`.)
        self.styles.line_pad = 0

    def get_content_width(self, container: Size, viewport: Size) -> int:
        return self.label.cell_length if isinstance(self.label, Content) else super().get_content_width(container, viewport)
