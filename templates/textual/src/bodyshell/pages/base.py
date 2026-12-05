"""What every page shares: it scrolls when it is longer than the content area, and ↑ ↓ (or k j) move between its
controls. A page without controls takes the focus itself, so that ↑ ↓ scroll it."""

from __future__ import annotations

from typing import TYPE_CHECKING, ClassVar

from textual.binding import Binding, BindingType
from textual.containers import Horizontal, VerticalScroll
from textual.content import Content
from textual.widget import Widget
from textual.widgets import Static

if TYPE_CHECKING:
    from ..app import ShellApp


class Page(VerticalScroll):
    """A page of the content area. Subclasses set `TITLE_KEY`, the key of their name, and compose their content."""

    TITLE_KEY: ClassVar[str] = ""
    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("up,k", "move(-1)", show=False),
        Binding("down,j", "move(1)", show=False),
    ]
    HINTS: ClassVar[tuple[tuple[str, str], ...]] = (("updown", "hint.scroll"),)

    @property
    def shell(self) -> ShellApp:
        return self.app  # type: ignore[return-value]

    def controls(self) -> list[Widget]:
        """The page's controls that can take the focus, in the order Tab visits them."""
        return [w for w in self.screen.focus_chain if self in w.ancestors]

    def opened(self) -> None:
        """Called each time the page becomes the one on screen; a page that wants the focus at once takes it here."""

    def action_move(self, step: int) -> None:
        controls = self.controls()
        if not controls:
            self.scroll_relative(y=step, animate=False)
            return
        focused = self.screen.focused
        if focused not in controls:
            controls[0 if step > 0 else -1].focus()
            return
        index = max(0, min(len(controls) - 1, controls.index(focused) + step))
        controls[index].focus()


def text(value: str, classes: str = "") -> Static:
    """A paragraph, taken as plain text (no markup, so that `[x]` stays as it is)."""
    return Static(Content(value), classes=classes)


class Field(Horizontal):
    """A label and what it is about, on one line: a setting and its control, or a name and its value."""

    def __init__(self, label: str, *children: Widget, id: str | None = None) -> None:
        super().__init__(Static(Content(label), classes="field-label"), *children, id=id, classes="field")
