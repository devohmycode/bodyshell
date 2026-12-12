"""Approval: a card where the agent asks before a tool runs, with three choices: Allow once, Always allow, Deny."""

from __future__ import annotations

from rich.cells import cell_len
from textual import events
from textual.content import Content
from textual.message import Message
from textual.reactive import reactive
from textual.widget import Widget

from ..i18n import t
from ..symbols import symbols_of
from .events import Answer
from .marks import Part, cut, lines

ANSWERS: tuple[Answer, ...] = ("once", "always", "deny")
CHOICE_KEYS = {"once": "agent.allow_once", "always": "agent.allow_always", "deny": "agent.deny"}
LETTERS = {"y": "once", "a": "always", "n": "deny"}
RISK_KEYS = {"low": "agent.risk_low", "medium": "agent.risk_medium", "high": "agent.risk_high"}
RISK_STYLES = {"low": "$text-muted", "medium": "$warning", "high": "bold $danger"}


class Approval(Widget, can_focus=True):
    """The tool, what it would touch, the risk and three choices. ← → then Enter (or Space), or y, a, n, answer;
    Esc stops the answer, and the tool call is cancelled. While the question is open, other letters and digits do
    nothing (so that `q` does not quit by accident); `?` opens the help."""

    KIND = "approval"
    MAX_WIDTH = 52

    choice: reactive[int] = reactive(0)

    class Answered(Message):
        def __init__(self, approval: Approval, answer: Answer) -> None:
            super().__init__()
            self.approval = approval
            self.answer = answer

        @property
        def control(self) -> Approval:
            return self.approval

    class Stopped(Message):
        """Esc on the card: the person stops the answer."""

    def __init__(self, tool_id: str, tool: str, touches: str, risk: str, *, id: str | None = None) -> None:
        super().__init__(id=id)
        self.tool_id = tool_id
        self.tool = tool
        self.touches = touches
        self.risk = risk

    def show(self, tool_id: str, tool: str, touches: str, risk: str) -> None:
        if (tool_id, tool, touches, risk) != (self.tool_id, self.tool, self.touches, self.risk):
            self.tool_id, self.tool, self.touches, self.risk = tool_id, tool, touches, risk
            self.refresh()

    # ------------------------------------------------------------------ drawing

    def _choices(self) -> list[str]:
        return [f"[ {t(CHOICE_KEYS[answer])} ]" for answer in ANSWERS]

    def render(self) -> Content:
        ascii = symbols_of(self).name == "ascii"
        corner_tl, corner_tr, corner_bl, corner_br, across, down = ("+", "+", "+", "+", "-", "|") if ascii else ("┌", "┐", "└", "┘", "─", "│")
        ellipsis = symbols_of(self).ellipsis
        width = max(12, min(self.size.width, self.MAX_WIDTH))
        inner = width - 4
        border = "$warning"

        title = t("agent.allow", tool=self.tool)
        risk = t(RISK_KEYS.get(self.risk, "agent.risk_low"))
        fill = width - 7 - cell_len(title) - cell_len(risk)
        if fill < 1:
            title_parts = cut([(title, "bold")], width - 5, ellipsis)
            used = sum(cell_len(text) for text, _ in title_parts)
            top = Content.assemble((f"{corner_tl} ", border), *title_parts, (" " + across * max(0, width - 4 - used) + corner_tr, border))
        else:
            top = Content.assemble(
                (f"{corner_tl} ", border),
                (title, "bold"),
                (f" {across * fill} ", border),
                (risk, RISK_STYLES.get(self.risk, "")),
                (f" {across}{corner_tr}", border),
            )

        def boxed(parts: list[Part]) -> Content:
            parts = cut(parts, inner, ellipsis)
            used = sum(cell_len(text) for text, _ in parts)
            return Content.assemble((f"{down} ", border), *parts, " " * (inner - used), (f" {down}", border))

        chosen = "bold $block-cursor-foreground on $block-cursor-background" if self.has_focus else "bold"
        choice_parts: list[Part] = []
        for index, label in enumerate(self._choices()):
            if index:
                choice_parts.append(("  ", ""))
            choice_parts.append((label, chosen if index == self.choice else ""))
        bottom = Content.styled(corner_bl + across * (width - 2) + corner_br, border)
        return lines(top, boxed([(self.touches, "")]), boxed(choice_parts), bottom)

    def get_content_height(self, container: object, viewport: object, width: int) -> int:
        return 4

    def on_focus(self) -> None:
        self.refresh()

    def on_blur(self) -> None:
        self.refresh()

    def watch_choice(self) -> None:
        self.refresh()

    # ------------------------------------------------------------------ answering

    def answer(self, answer: Answer) -> None:
        self.post_message(self.Answered(self, answer))

    async def _on_key(self, event: events.Key) -> None:
        key = event.key
        if key in ("left", "right"):
            self.choice = max(0, min(len(ANSWERS) - 1, self.choice + (1 if key == "right" else -1)))
        elif key in ("enter", "space"):
            self.answer(ANSWERS[self.choice])
        elif event.character in LETTERS:
            self.answer(LETTERS[event.character])  # type: ignore[arg-type]
        elif key == "escape":
            self.post_message(self.Stopped())
        elif not (event.is_printable and event.character != "?"):
            return  # Tab, ?, Ctrl+C...: the shell's
        event.stop()
        event.prevent_default()

    def on_click(self, event: events.Click) -> None:
        event.stop()
        self.focus()
        if event.y != 2:
            return
        x = 2
        for index, label in enumerate(self._choices()):
            if x <= event.x < x + cell_len(label):
                self.choice = index
                self.answer(ANSWERS[index])
                return
            x += cell_len(label) + 2

    def status_hints(self) -> tuple[tuple[str, str, int], ...]:
        """The keys of the card, as the shell's status bar shows them."""
        s = symbols_of(self)
        return (
            (s.left_right, t("agent.hint_choose"), 9),
            ("Enter", t("agent.hint_answer"), 8),
            ("y", t("agent.hint_once"), 7),
            ("a", t("agent.hint_always"), 6),
            ("n", t("agent.hint_deny"), 5),
            ("?", t("agent.hint_help"), 4),
        )
