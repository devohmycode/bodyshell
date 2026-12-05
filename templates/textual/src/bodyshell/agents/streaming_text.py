"""Streaming text: text that arrives in pieces, with a `▍` mark at its end while it comes."""

from __future__ import annotations

from textual.content import Content
from textual.widget import Widget

from .marks import mark


class StreamingText(Widget):
    """Text that wraps at the width of the area; while `streaming`, its end carries the `▍` mark (`_` in ASCII)."""

    KIND = "text"

    def __init__(self, text: str = "", streaming: bool = False, *, id: str | None = None, classes: str | None = None) -> None:
        super().__init__(id=id, classes=classes)
        self.text = text
        self.streaming = streaming

    def show(self, text: str, streaming: bool) -> None:
        if (text, streaming) != (self.text, self.streaming):
            self.text, self.streaming = text, streaming
            self.refresh(layout=True)

    def render(self) -> Content:
        if self.streaming:
            return Content.assemble(self.text, (mark(self, "arriving"), "$accent"))
        return Content(self.text)
