"""A sign that work goes on: a progress bar."""

from __future__ import annotations

from typing import ClassVar

from textual.content import Content
from textual.reactive import reactive
from textual.widget import Widget

from ..symbols import symbols_of


class ProgressBar(Widget):
    """A bar that fills from 0 to 100 %, `████████░░░░  60%` (`[#####-----]  60%` in ASCII). Set `progress`, from
    0.0 to 1.0."""

    COMPONENT_CLASSES: ClassVar[set[str]] = {"progress--full", "progress--empty", "progress--label"}

    progress: reactive[float] = reactive(0.0)

    def validate_progress(self, progress: float) -> float:
        return max(0.0, min(1.0, progress))

    def render(self) -> Content:
        s = symbols_of(self)
        label = f"{round(self.progress * 100):>4}%"
        room = max(0, self.size.width - len(label) - 1 - len(s.bar_left) - len(s.bar_right))
        full = round(room * self.progress)
        return Content.assemble(
            s.bar_left,
            (s.bar_full * full, self.get_visual_style("progress--full")),
            (s.bar_empty * (room - full), self.get_visual_style("progress--empty")),
            s.bar_right,
            " ",
            (label, self.get_visual_style("progress--label")),
        )

    def get_content_height(self, container: object, viewport: object, width: int) -> int:
        return 1
