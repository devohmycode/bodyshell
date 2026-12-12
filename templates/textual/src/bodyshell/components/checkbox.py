"""A box to tick."""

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


class CheckBox(Widget, can_focus=True):
    """A box to tick, `[✓] Label` (`[x]` in ASCII). Enter, Space or a click ticks and unticks it."""

    BINDINGS: ClassVar[list[BindingType]] = [Binding("enter,space", "toggle", show=False)]
    COMPONENT_CLASSES: ClassVar[set[str]] = {"checkbox--box", "checkbox--label"}
    HINTS: ClassVar[Hints] = (("enter", "hint.tick"),)

    value: reactive[bool] = reactive(False)

    class Changed(Message):
        def __init__(self, checkbox: CheckBox, value: bool) -> None:
            super().__init__()
            self.checkbox = checkbox
            self.value = value

        @property
        def control(self) -> CheckBox:
            return self.checkbox

    def __init__(self, label: str, value: bool = False, *, id: str | None = None, classes: str | None = None) -> None:
        super().__init__(id=id, classes=classes)
        self.label = label
        self.set_reactive(CheckBox.value, value)

    def render(self) -> Content:
        s = symbols_of(self)
        box = s.check_on if self.value else s.check_off
        return Content.assemble(
            (box, self.get_visual_style("checkbox--box")),
            " ",
            (self.label, self.get_visual_style("checkbox--label")),
        )

    def action_toggle(self) -> None:
        self.value = not self.value
        self.post_message(self.Changed(self, self.value))

    def on_click(self, event: events.Click) -> None:
        event.stop()
        self.focus()
        self.action_toggle()
