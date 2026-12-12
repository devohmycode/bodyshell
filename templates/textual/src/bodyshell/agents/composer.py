"""Composer: the field where a message is written, with its prompt mark `>` and a placeholder."""

from __future__ import annotations

from textual import events
from textual.containers import Horizontal
from textual.content import Content
from textual.message import Message
from textual.widgets import Static, TextArea

from ..i18n import t
from ..symbols import symbols_of
from .marks import mark

NEW_LINE_KEYS = ("ctrl+j", "alt+enter", "shift+enter")
"""Keys that add a line (Alt+Enter and Shift+Enter where the terminal reports them)."""


class ComposerInput(TextArea):
    """The text of the composer: one line, growing to five. Every printable key goes into it, `q`, the digits and
    `?` included, while it takes text; while the agent answers it takes none and says why, swallows letters and
    digits, and leaves `?` to the help."""

    @property
    def composer(self) -> Composer:
        parent = self.parent
        assert isinstance(parent, Composer)
        return parent

    async def _on_key(self, event: events.Key) -> None:
        composer = self.composer
        key = event.key
        if key == "tab":
            composer.post_message(Composer.Left())
        elif key in ("pageup", "pagedown"):
            composer.post_message(Composer.Scrolled(-1 if key == "pageup" else 1))
        elif key == "escape":
            if not composer.busy:
                return  # the shell's: back to the pane
            composer.post_message(Composer.Stopped())
        elif self.read_only:
            if not (event.is_printable and event.character != "?"):
                return
        elif key == "enter":
            composer.post_message(Composer.Submitted(self.text))
        elif key in NEW_LINE_KEYS:
            start, end = self.selection
            self.replace("\n", start, end, maintain_selection_offset=False)
        elif key == "up" and not self.text and composer.history:
            self.load_text(composer.history[-1])
            self.move_cursor(self.document.end)
        else:
            await super()._on_key(event)
            return
        event.stop()
        event.prevent_default()

    def status_hints(self) -> tuple[tuple[str, str, int], ...]:
        """The keys of the composer, as the shell's status bar shows them."""
        composer = self.composer
        if composer.busy:
            return (
                ("Esc", t("agent.hint_stop"), 9),
                ("Tab", t("agent.hint_conversation"), 7),
                ("PgUp PgDn", t("agent.hint_scroll"), 6),
                ("Ctrl+B", t("agent.hint_pane"), 1),
                ("?", t("agent.hint_help"), 8),
            )
        hints = [("Enter", t("agent.hint_send"), 9), ("Ctrl+J", t("agent.hint_new_line"), 5)]
        if not self.text and composer.history:
            hints.append((mark(self, "up"), t("agent.hint_last"), 4))
        hints += [
            ("Tab", t("agent.hint_conversation"), 7),
            ("Esc", t("agent.hint_back"), 3),
            ("Ctrl+B", t("agent.hint_pane"), 1),
            ("Ctrl+C", t("agent.hint_quit"), 8),
        ]
        return tuple(hints)


class Composer(Horizontal):
    """`> ` and the text of the message. Enter sends it, Ctrl+J (or Alt+Enter) adds a line, ↑ in an empty composer
    brings back the last message sent, Tab goes to the conversation, PgUp and PgDn scroll it. While the agent answers
    (`busy`), Esc stops it; otherwise Esc goes back to the pane."""

    KIND = "composer"

    class Submitted(Message):
        def __init__(self, text: str) -> None:
            super().__init__()
            self.text = text

    class Stopped(Message):
        """Esc while the agent answers."""

    class Left(Message):
        """Tab: the focus goes to the conversation."""

    class Scrolled(Message):
        def __init__(self, pages: int) -> None:
            super().__init__()
            self.pages = pages

    def __init__(self, *, id: str | None = None, classes: str | None = None) -> None:
        super().__init__(id=id, classes=classes)
        self.busy = False
        self.waiting = False
        self.history: list[str] = []

    def compose(self):
        yield Static(Content(">"), classes="composer-mark")
        yield ComposerInput(
            soft_wrap=True,
            show_line_numbers=False,
            tab_behavior="focus",
            compact=True,
            highlight_cursor_line=False,
            placeholder=t("agent.placeholder"),
        )

    @property
    def input(self) -> ComposerInput:
        return self.query_one(ComposerInput)

    def set_state(self, busy: bool, waiting: bool) -> None:
        """Whether the agent answers, and whether it waits for an approval: the composer then takes no text."""
        self.busy, self.waiting = busy, waiting
        field = self.input
        field.read_only = busy
        ellipsis = symbols_of(self).ellipsis
        if waiting:
            field.placeholder = t("agent.waiting", ellipsis=ellipsis)
        elif busy:
            field.placeholder = t("agent.answering", ellipsis=ellipsis)
        else:
            field.placeholder = t("agent.placeholder")

    def clear(self) -> None:
        self.input.clear()
