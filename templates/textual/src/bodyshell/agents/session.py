"""The agent behind the page, and the session that joins it to the conversation.

To plug a real agent in, write a class with the same four members as `AgentSource` and give it to the page
(`AgentPage.SOURCE`): `send` starts an answer and reports it through `emit`, one event at a time, on the app's
thread; `answer` passes on the person's answer to an approval; `stop` ends the answer and emits `TurnStopped()`.
A source that works in a thread worker calls `app.call_from_thread(emit, event)`. The template holds no network code
and no key.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Protocol

from .clock import Clock, Pending
from .events import Answer, ApprovalAnswered, ApprovalAsked, Chat, Event, ReasoningBlock, TurnStarted, apply


class AgentSource(Protocol):
    model: str
    """The model's name, for the status line."""
    context_limit: int
    """How many tokens its context holds, for the context meter."""

    def send(self, text: str, emit: Callable[[Event], None]) -> None:
        """Starts answering `text`, and reports what happens through `emit`."""
        ...

    def answer(self, id: str, answer: Answer) -> None:
        """The person's answer to the approval of the tool call `id`: `once`, `always` or `deny`."""
        ...

    def stop(self) -> None:
        """Stops the answer in progress, then emits `TurnStopped()`."""
        ...


class AgentSession:
    """The conversation and what changes it: the person's messages and answers, and the agent's events.

    It outlives the page's widgets (the shell composes them again when the language changes); the page draws it after
    each change, through `on_change`.
    """

    TICK = 1.0
    """How often the reasoning's seconds are counted again while the model thinks."""

    def __init__(self, source: AgentSource, clock: Clock) -> None:
        self.source = source
        self.clock = clock
        self.chat = Chat(limit=source.context_limit)
        self.history: list[str] = []
        """The messages sent, the latest last (↑ in an empty composer brings it back)."""
        self.on_change: Callable[[], None] = lambda: None
        self._tick: Pending | None = None

    def send(self, text: str) -> bool:
        """Sends a message; False when the agent is still answering or the message is empty."""
        if self.chat.busy or not text.strip():
            return False
        self.history.append(text)
        self.emit(TurnStarted("user", text))
        self.source.send(text, self.emit)
        return True

    def emit(self, event: Event) -> None:
        """Applies an event of the agent (or of the person) and draws the result."""
        self.chat = apply(self.chat, event, self.clock.now())
        if isinstance(event, ApprovalAsked):
            asked = self.chat.asking()
            if asked is None or asked.id != event.id:
                # The tool is always allowed: the agent goes on without asking.
                self.source.answer(event.id, "always")
        self._count_seconds()
        self.on_change()

    def answer(self, id: str, answer: Answer) -> None:
        """The person's answer to an approval."""
        asked = self.chat.asking()
        if asked is None or asked.id != id:
            return
        self.chat = apply(self.chat, ApprovalAnswered(id, answer), self.clock.now())
        self.on_change()
        self.source.answer(id, answer)

    def stop(self) -> None:
        """Stops the answer in progress (the source then emits `TurnStopped`)."""
        if self.chat.busy:
            self.source.stop()

    def replace(self, chat: Chat) -> None:
        """Replaces the conversation (folding a block, for instance) and draws it."""
        self.chat = chat
        self.on_change()

    def _count_seconds(self) -> None:
        blocks = self.chat.turns[-1].blocks if self.chat.turns else ()
        thinking = any(isinstance(block, ReasoningBlock) and block.running for block in blocks)
        if thinking and self._tick is None:
            self._tick = self.clock.later(self.TICK, self._ticked)

    def _ticked(self) -> None:
        self._tick = None
        self._count_seconds()
        self.on_change()
