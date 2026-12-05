"""Reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text."""

from __future__ import annotations

from textual.containers import Vertical
from textual.content import Content
from textual.widgets import Static

from ..i18n import t
from ..symbols import symbols_of
from .events import ReasoningBlock
from .marks import Drawn, Part, line, mark


class ReasoningLine(Drawn):
    """The reasoning's one line; the selected block of the focused conversation draws it as a selected row."""

    def __init__(self, label: list[Part]) -> None:
        super().__init__()
        self.label = label

    def rows(self, width: int) -> list[Content]:
        return [line(self, self.label, width=width)]


class Reasoning(Vertical):
    """`Thinking… 3 s` (counted on the page's clock) while the model thinks; then `▸ Thought for 4 s`, folded, and
    `▾ Thought for 4 s` with its text once unfolded (Enter or Space on the block)."""

    KIND = "reasoning"

    def __init__(self, block: ReasoningBlock, now: float = 0.0, selected: bool = False, *, id: str | None = None) -> None:
        super().__init__(id=id)
        self.block = block
        self.now = now
        self.selected = selected

    def compose(self):
        yield ReasoningLine(self._label())
        yield Static(Content(self.block.text), classes="reasoning-text")

    def on_mount(self) -> None:
        self._apply()

    def show(self, block: ReasoningBlock, now: float = 0.0, selected: bool = False) -> None:
        if (block, int(now), selected) == (self.block, int(self.now), self.selected):
            return
        self.block, self.now, self.selected = block, now, selected
        if self.is_mounted:
            self._apply()

    def _label(self) -> list[Part]:
        block = self.block
        style = "" if self.selected else "$text-muted"
        if block.running:
            seconds = max(0, int(self.now - block.started))
            text = t("agent.thinking", ellipsis=symbols_of(self).ellipsis, seconds=seconds)
            return [(f"{mark(self, 'unfolded')} ", style), (text, style)] if not block.folded else [(text, style)]
        sign = mark(self, "folded" if block.folded else "unfolded")
        return [(f"{sign} ", style), (t("agent.thought", seconds=round(block.seconds or 0)), style)]

    def _apply(self) -> None:
        head = self.query_one(ReasoningLine)
        head.label = self._label()
        head.set_class(self.selected, "-selected")
        head.refresh()
        text = self.query_one(".reasoning-text", Static)
        text.update(Content(self.block.text))
        text.display = not self.block.folded and bool(self.block.text)
