"""Plan: the agent's task list with a count, `Plan 1/3`, each task with its state mark."""

from __future__ import annotations

from textual.content import Content

from ..i18n import t
from .events import PlanBlock
from .marks import Drawn, line, state_mark


class Plan(Drawn):
    """`Plan 1/3` (tasks done over tasks), then each task: `✓` done, `●` running, `○` waiting, `✗` failed,
    `–` cancelled (`+ * o x -` in ASCII)."""

    KIND = "plan"

    def __init__(self, plan: PlanBlock, *, id: str | None = None, classes: str | None = None) -> None:
        super().__init__(id=id, classes=classes)
        self.plan = plan

    def show(self, plan: PlanBlock) -> None:
        if plan != self.plan:
            self.plan = plan
            self.refresh(layout=True)

    def rows(self, width: int) -> list[Content]:
        title = t("agent.plan", done=self.plan.done, total=len(self.plan.tasks))
        rows = [line(self, [(title, "bold")], width=width)]
        for task in self.plan.tasks:
            rows.append(line(self, [("  ", ""), state_mark(self, task.state), (" ", ""), (task.title, "")], width=width))
        return rows
