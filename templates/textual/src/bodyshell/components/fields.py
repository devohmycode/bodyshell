"""Controls that hold a value: text field, checkbox, a row of choices, a list that opens."""

from __future__ import annotations

from typing import ClassVar

from textual import events, on
from textual.binding import Binding, BindingType
from textual.containers import Vertical
from textual.content import Content
from textual.message import Message
from textual.reactive import reactive
from textual.widget import Widget
from textual.widgets import Input, OptionList, Static
from textual.widgets.option_list import Option

from ..symbols import symbols_of

Hints = tuple[tuple[str, str], ...]
"""Keys a control answers, for the status bar: (key, key of its text), `updown`, `leftright` or `enter` for the key."""


class TextField(Input):
    """A line of text to type. Every printable key goes into the field, so `q` and the digits do not act there."""

    HINTS: ClassVar[Hints] = (("enter", "hint.submit"),)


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
