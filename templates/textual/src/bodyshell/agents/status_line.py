"""Status line: the model's name, the context used over its limit with a percentage, and the agent's state."""

from __future__ import annotations

from textual.content import Content

from ..i18n import t
from ..symbols import symbols_of
from .marks import Drawn, line, tokens

STATUS_KEYS = {
    "ready": "agent.status_ready",
    "thinking": "agent.status_thinking",
    "writing": "agent.status_writing",
    "tool": "agent.status_tool",
    "approval": "agent.status_approval",
    "stopped": "agent.status_stopped",
    "error": "agent.status_error",
}


def meter_style(percent: int) -> str:
    """The context meter's colour: muted, `warning` from 80 %, `danger` from 95 %."""
    return "$danger" if percent >= 95 else "$warning" if percent >= 80 else "$text-muted"


class StatusLine(Drawn):
    """`demo-model · 12.4k / 200k (6%) · writing…`"""

    KIND = "status"

    def __init__(
        self,
        model: str = "",
        used: int = 0,
        limit: int = 0,
        status: str = "ready",
        *,
        id: str | None = None,
        classes: str | None = None,
    ) -> None:
        super().__init__(id=id, classes=classes)
        self.model, self.used, self.limit, self.status = model, used, limit, status

    def show(self, model: str, used: int, limit: int, status: str) -> None:
        if (model, used, limit, status) != (self.model, self.used, self.limit, self.status):
            self.model, self.used, self.limit, self.status = model, used, limit, status
            self.refresh()

    @property
    def percent(self) -> int:
        return round(self.used * 100 / self.limit) if self.limit else 0

    def rows(self, width: int) -> list[Content]:
        s = symbols_of(self)
        dot = f" {s.dot} "
        meter = t("agent.context", used=tokens(self.used), limit=tokens(self.limit), percent=self.percent)
        state = t(STATUS_KEYS.get(self.status, "agent.status_ready"), ellipsis=s.ellipsis)
        parts = [(self.model, ""), (dot, ""), (meter, meter_style(self.percent)), (dot, ""), (state, "")]
        return [line(self, parts if self.model else parts[2:], width=width)]
