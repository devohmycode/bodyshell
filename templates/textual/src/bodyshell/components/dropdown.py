"""A value picked from a list that opens below it."""

from __future__ import annotations

from typing import ClassVar

from textual import events, on
from textual.binding import Binding, BindingType
from textual.containers import Vertical
from textual.content import Content
from textual.message import Message
from textual.reactive import reactive
from textual.widgets import OptionList, Static
from textual.widgets.option_list import Option

from ..symbols import symbols_of
from .hints import Hints


class DropdownValue(Static):
    """The closed dropdown: `[ English ▾ ]`."""


class DropdownList(OptionList):
    """The open dropdown, laid over the screen below the value."""

    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("escape", "close", show=False),
        Binding("k", "cursor_up", show=False),
        Binding("j", "cursor_down", show=False),
        Binding("space", "select", show=False),
    ]
    HINTS: ClassVar[Hints] = (("updown", "hint.move"), ("enter", "hint.choose"))

    def action_close(self) -> None:
        dropdown = self.parent
        if isinstance(dropdown, Dropdown):
            dropdown.close()


class Dropdown(Vertical, can_focus=True):
    """A value picked from a list that opens below it, `[ English ▾ ]`. Enter or Space opens the list, ← → change
    the value without opening it, and ↑ ↓ are left to the page, which moves to the next setting."""

    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("enter,space", "open", show=False),
        Binding("left", "move(-1)", show=False),
        Binding("right", "move(1)", show=False),
    ]
    HINTS: ClassVar[Hints] = (("leftright", "hint.change"), ("enter", "hint.open_list"))

    value: reactive[str] = reactive("")
    expanded: reactive[bool] = reactive(False)

    class Changed(Message):
        def __init__(self, dropdown: Dropdown, value: str) -> None:
            super().__init__()
            self.dropdown = dropdown
            self.value = value

        @property
        def control(self) -> Dropdown:
            return self.dropdown

    def __init__(
        self,
        options: list[tuple[str, str]],
        value: str | None = None,
        *,
        id: str | None = None,
        classes: str | None = None,
    ) -> None:
        """`options` are (value, label) pairs; `value` is the one shown (the first one when None)."""
        super().__init__(id=id, classes=classes)
        self.options = options
        values = [v for v, _ in options]
        self.set_reactive(Dropdown.value, value if value in values else values[0])

    def compose(self):
        yield DropdownValue(self._value_text())
        yield DropdownList(*[Option(Content(label), id=v) for v, label in self.options])

    def _value_text(self) -> Content:
        width = max(len(label) for _, label in self.options)
        label = dict(self.options)[self.value]
        return Content(f"[ {label.ljust(width)} {symbols_of(self).arrow_down} ]")

    def watch_value(self) -> None:
        if self.is_mounted:
            self.query_one(DropdownValue).update(self._value_text())

    def watch_expanded(self, expanded: bool) -> None:
        self.set_class(expanded, "-expanded")
        if not self.is_mounted:
            return
        items = self.query_one(DropdownList)
        if expanded:
            items.highlighted = [v for v, _ in self.options].index(self.value)
            items.focus()
        elif self.app.focused is items:
            self.focus()

    def select(self, value: str) -> None:
        if value != self.value:
            self.value = value
            self.post_message(self.Changed(self, value))

    def action_open(self) -> None:
        self.expanded = True

    def close(self) -> None:
        self.expanded = False

    def action_move(self, step: int) -> None:
        values = [v for v, _ in self.options]
        index = max(0, min(len(values) - 1, values.index(self.value) + step))
        self.select(values[index])

    @on(DropdownList.OptionSelected)
    def _picked(self, event: OptionList.OptionSelected) -> None:
        event.stop()
        if event.option.id is not None:
            self.select(event.option.id)
        self.close()

    @on(events.DescendantBlur)
    def _list_left(self, event: events.DescendantBlur) -> None:
        if isinstance(event.widget, DropdownList):
            self.expanded = False

    def on_click(self, event: events.Click) -> None:
        if isinstance(event.widget, DropdownValue) or event.widget is self:
            event.stop()
            self.focus()
            self.expanded = not self.expanded
