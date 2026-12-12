"""Conversation: the turns, scrolling, following the latest line or letting go of it."""

from __future__ import annotations

from typing import ClassVar

from textual.actions import SkipAction
from textual.binding import Binding, BindingType
from textual.containers import VerticalScroll
from textual.content import Content
from textual.message import Message as TextualMessage
from textual.widgets import Static

from ..i18n import t
from ..symbols import symbols_of
from .events import Chat, foldable
from .marks import mark
from .message import Message


class NewMark(Static):
    """`↓ new`, in the bottom right corner, when something arrives while the reader has scrolled up."""


class Conversation(VerticalScroll, can_focus=True):
    """The turns, which scroll. It follows the latest line while the reader is at the bottom; scrolling up lets go,
    and a `↓ new` mark shows when something arrives; End comes back and follows again. With the focus, ↑ ↓ (or k j)
    move between the blocks that fold (reasoning, tool calls) and Enter or Space folds or unfolds one; PgUp and PgDn
    scroll; Tab goes to the composer; Esc stops the answer in progress, or goes back to the pane."""

    KIND = "conversation"
    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("up,k", "select(-1)", show=False),
        Binding("down,j", "select(1)", show=False),
        Binding("enter,space", "fold", show=False),
        Binding("end", "latest", show=False),
        Binding("tab", "leave", show=False),
        Binding("escape", "escape", show=False),
    ]

    class Folded(TextualMessage):
        """Enter or Space on a block that folds: its (turn, block) position."""

        def __init__(self, position: tuple[int, int]) -> None:
            super().__init__()
            self.position = position

    class Left(TextualMessage):
        """Tab: the focus goes to the composer."""

    class Stopped(TextualMessage):
        """Esc while the agent answers."""

    def __init__(self, *, id: str | None = None, classes: str | None = None) -> None:
        super().__init__(id=id, classes=classes)
        self.chat = Chat()
        self.now = 0.0
        self.following = True
        self.selected: tuple[int, int] | None = None

    def compose(self):
        yield NewMark(Content(""), classes="new-mark")

    # ------------------------------------------------------------------ drawing

    def show(self, chat: Chat, now: float = 0.0) -> None:
        """Draws the conversation: the turns already there are updated, the new ones added."""
        changed = chat.turns != self.chat.turns
        self.chat, self.now = chat, now
        if self.has_focus and self.selected is None and foldable(chat):
            self.selected = foldable(chat)[-1]
        selected = self.selected if self.has_focus else None
        messages = list(self.query_children(Message))
        for position, turn in enumerate(chat.turns):
            if position < len(messages):
                messages[position].show(turn, now, selected)
            else:
                self.mount(Message(turn, position, now=now, selected=selected))
        for extra in messages[len(chat.turns) :]:
            extra.remove()
        if not changed:
            return
        if self.following:
            self.scroll_end(animate=False)
        else:
            self._mark(True)

    def _mark(self, visible: bool) -> None:
        new = self.query_one(NewMark)
        if visible:
            new.update(Content.assemble((f"{mark(self, 'more')} {t('agent.new')}", "bold $accent")))
        new.display = visible

    def watch_scroll_y(self, old_value: float, new_value: float) -> None:
        super().watch_scroll_y(old_value, new_value)
        self.following = new_value >= self.max_scroll_y
        if self.following:
            self._mark(False)

    # ------------------------------------------------------------------ keys

    def _blocks(self) -> list[tuple[int, int]]:
        return foldable(self.chat)

    def on_focus(self) -> None:
        # ↑ ↓ start from the latest block that folds, where the agent was last busy.
        blocks = self._blocks()
        self.selected = blocks[-1] if blocks else None
        self.show(self.chat, self.now)

    def on_blur(self) -> None:
        self.show(self.chat, self.now)

    def action_select(self, step: int) -> None:
        blocks = self._blocks()
        if not blocks:
            self.scroll_relative(y=step, animate=False)
            return
        index = blocks.index(self.selected) + step if self.selected in blocks else len(blocks) - 1
        self.selected = blocks[max(0, min(len(blocks) - 1, index))]
        self.show(self.chat, self.now)
        widget = self.block_widget(self.selected)
        if widget is not None:
            self.scroll_to_widget(widget, animate=False)

    def action_fold(self) -> None:
        if self.selected in self._blocks():
            self.post_message(self.Folded(self.selected))  # type: ignore[arg-type]

    def action_latest(self) -> None:
        self.following = True
        self._mark(False)
        self.scroll_end(animate=False)

    def action_leave(self) -> None:
        self.post_message(self.Left())

    def action_escape(self) -> None:
        if not self.chat.busy:
            raise SkipAction()  # the shell's Esc: back to the pane
        self.post_message(self.Stopped())

    def block_widget(self, position: tuple[int, int]):
        turn, block = position
        messages = list(self.query_children(Message))
        return messages[turn].block_widget(block) if turn < len(messages) else None

    def status_hints(self) -> tuple[tuple[str, str, int], ...]:
        """The keys of the conversation, as the shell's status bar shows them."""
        s = symbols_of(self)
        hints = [
            (s.up_down, t("agent.hint_move"), 7),
            ("Enter", t("agent.hint_fold"), 6),
            ("PgUp PgDn", t("agent.hint_scroll"), 5),
            ("End", t("agent.hint_latest"), 4),
            ("Tab", t("agent.hint_composer"), 3),
            ("Esc", t("agent.hint_stop") if self.chat.busy else t("agent.hint_back"), 2),
            ("Ctrl+B", t("agent.hint_pane"), 1),
            ("?", t("agent.hint_help"), 9),
            ("q", t("agent.hint_quit"), 8),
        ]
        return tuple(hints)
