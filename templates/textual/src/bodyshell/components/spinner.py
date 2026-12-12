"""A sign that work goes on: a spinner."""

from __future__ import annotations

from typing import ClassVar

from textual.content import Content
from textual.reactive import reactive
from textual.timer import Timer
from textual.widget import Widget

from ..symbols import symbols_of


class Spinner(Widget):
    """A turning sign and a label, `⠋ Working` (`| Working` in ASCII), while `spinning` is true."""

    COMPONENT_CLASSES: ClassVar[set[str]] = {"spinner--frame"}
    INTERVAL = 0.1

    spinning: reactive[bool] = reactive(False)
    frame: reactive[int] = reactive(0)

    def __init__(self, label: str = "", *, id: str | None = None, classes: str | None = None) -> None:
        super().__init__(id=id, classes=classes)
        self.label = label
        self._timer: Timer | None = None

    def on_mount(self) -> None:
        self._timer = self.set_interval(self.INTERVAL, self._turn, pause=not self.spinning)

    def _turn(self) -> None:
        self.frame = (self.frame + 1) % len(symbols_of(self).spinner)

    def watch_spinning(self, spinning: bool) -> None:
        if self._timer is not None:
            if spinning:
                self._timer.resume()
            else:
                self._timer.pause()
        self.frame = 0

    def render(self) -> Content:
        frames = symbols_of(self).spinner
        sign = frames[self.frame % len(frames)] if self.spinning else " "
        return Content.assemble((sign, self.get_visual_style("spinner--frame")), " ", self.label)

    def get_content_height(self, container: object, viewport: object, width: int) -> int:
        return 1
