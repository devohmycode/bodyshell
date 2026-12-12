"""Radio buttons in a row."""

from __future__ import annotations

from typing import ClassVar

from textual import events
from textual.binding import Binding, BindingType
from textual.content import Content
from textual.message import Message
from textual.reactive import reactive
from textual.widget import Widget

from ..symbols import symbols_of
from .hints import Hints


class Choice(Widget, can_focus=True):
    """A row of radio buttons, `( ) System   (•) Dark   ( ) Light`. ← → change the value; Enter or Space takes the next."""

    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("left", "move(-1)", show=False),
        Binding("right", "move(1)", show=False),
        Binding("enter,space", "move(1, True)", show=False),
    ]
    COMPONENT_CLASSES: ClassVar[set[str]] = {"choice--selected", "choice--option"}
    HINTS: ClassVar[Hints] = (("leftright", "hint.change"), ("enter", "hint.choose"))
    GAP = 3

    value: reactive[str] = reactive("")

    class Changed(Message):
        def __init__(self, choice: Choice, value: str) -> None:
            super().__init__()
            self.choice = choice
            self.value = value

        @property
        def control(self) -> Choice:
            return self.choice

    def __init__(
        self,
        options: list[tuple[str, str]],
        value: str | None = None,
        *,
        id: str | None = None,
        classes: str | None = None,
    ) -> None:
        """`options` are (value, label) pairs; `value` is the one selected (the first one when None)."""
        super().__init__(id=id, classes=classes)
        self.options = options
        values = [v for v, _ in options]
        self.set_reactive(Choice.value, value if value in values else values[0])

    @property
    def index(self) -> int:
        return [v for v, _ in self.options].index(self.value)

    def _parts(self) -> list[str]:
        s = symbols_of(self)
        return [f"{s.radio_on if v == self.value else s.radio_off} {label}" for v, label in self.options]

    def render(self) -> Content:
        selected = self.get_visual_style("choice--selected")
        other = self.get_visual_style("choice--option")
        pieces: list[str | tuple[str, object]] = []
        for i, (part, (v, _)) in enumerate(zip(self._parts(), self.options)):
            if i:
                pieces.append(" " * self.GAP)
            pieces.append((part, selected if v == self.value else other))
        return Content.assemble(*pieces)  # type: ignore[arg-type]

    def get_content_width(self, container: object, viewport: object) -> int:
        parts = self._parts()
        return sum(len(p) for p in parts) + self.GAP * (len(parts) - 1)

    def get_content_height(self, container: object, viewport: object, width: int) -> int:
        return 1

    def select(self, value: str) -> None:
        """Selects a value and says so, as a key or a click would."""
        if value != self.value:
            self.value = value
            self.post_message(self.Changed(self, value))

    def action_move(self, step: int, wrap: bool = False) -> None:
        count = len(self.options)
        index = self.index + step
        index = index % count if wrap else max(0, min(count - 1, index))
        self.select(self.options[index][0])

    def on_click(self, event: events.Click) -> None:
        event.stop()
        self.focus()
        x = 0
        for part, (v, _) in zip(self._parts(), self.options):
            if x <= event.x < x + len(part):
                self.select(v)
                return
            x += len(part) + self.GAP
