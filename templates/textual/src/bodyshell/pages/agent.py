"""The Agent page (module `agents`): a conversation with an AI agent, the composer pinned below it.

The page draws an `AgentSession` and passes on what the person does: messages, answers to approvals, Esc. The agent
is `AgentPage.SOURCE` (the demo, by default) and runs on `AgentPage.CLOCK`; tests give a clock they move by hand.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import ClassVar
from weakref import WeakKeyDictionary

from textual import on
from textual.app import App
from textual.containers import Vertical
from textual.widgets import Rule
from textual.widget import Widget

from ..actions import Action
from ..i18n import t
from ..agents.approval import Approval
from ..agents.clock import AppClock, Clock
from ..agents.composer import Composer, ComposerInput
from ..agents.conversation import Conversation
from ..agents.demo import DemoAgent
from ..agents.events import foldable, toggled
from ..agents.session import AgentSession, AgentSource
from ..agents.status_line import StatusLine
from ..symbols import symbols_of
from .base import Page

SESSIONS: WeakKeyDictionary[App[object], AgentSession] = WeakKeyDictionary()
"""The session of each app: it outlives the page's widgets, which the shell composes again when the language or the
symbols change."""


class AgentPage(Page, can_focus=False):
    TITLE_KEY = "agent.title"
    CLOCK: ClassVar[Callable[[App[object]], Clock]] = AppClock
    # @bodyshell-example agent-demo
    SOURCE: ClassVar[Callable[[Clock], AgentSource]] = DemoAgent
    # @bodyshell-example-end
    _asking = False

    def compose(self):
        yield Conversation(id="agent-conversation")
        with Vertical(id="agent-bottom"):
            yield Rule(line_style="ascii" if symbols_of(self).name == "ascii" else "solid", id="agent-rule")
            yield Composer(id="agent-composer")
            yield StatusLine(id="agent-status")

    @property
    def session(self) -> AgentSession:
        session = SESSIONS.get(self.app)
        if session is None:
            # @bodyshell-example agent-model
            clock = type(self).CLOCK(self.app)
            session = AgentSession(type(self).SOURCE(clock), clock)
            # @bodyshell-example-end
            SESSIONS[self.app] = session
        return session

    def on_mount(self) -> None:
        session = self.session
        session.on_change = self._changed
        self.query_one(Composer).history = session.history
        self._asking = session.chat.asking() is not None
        self._draw()

    def on_unmount(self) -> None:
        session = SESSIONS.get(self.app)
        if session is not None and session.on_change == self._changed:
            session.on_change = lambda: None

    @property
    def current(self) -> bool:
        return self.shell.page_id == self.id

    def opened(self) -> None:
        """The composer has the focus when the page opens (the approval, while one waits for an answer)."""
        self.call_after_refresh(self._focus_approval if self._asking else self._focus_composer)

    # ------------------------------------------------------------------ drawing

    def _draw(self) -> None:
        session = self.session
        chat = session.chat
        # @bodyshell-example conversation, message, plan, reasoning, streaming, tool-call, approval, diff, code-block
        conversation = self.query_one(Conversation)
        conversation.show(chat, session.clock.now())
        # @bodyshell-example-end
        # @bodyshell-example composer
        self.query_one(Composer).set_state(chat.busy, chat.asking() is not None)
        # @bodyshell-example-end
        # @bodyshell-example status-line
        self.query_one(StatusLine).show(session.source.model, chat.used, chat.limit, chat.status)
        # @bodyshell-example-end
        self.shell.refresh_status()

    def _changed(self) -> None:
        asking = self.session.chat.asking() is not None
        self._draw()
        if asking != self._asking and self.current:
            # An approval takes the focus when it comes, and gives it back to the composer once answered.
            self.call_after_refresh(self._focus_approval if asking else self._focus_composer)
        self._asking = asking

    def _focus_composer(self) -> None:
        self.query_one(ComposerInput).focus()

    def _focus_approval(self, tries: int = 5) -> None:
        cards = self.query(Approval)
        if cards:
            cards.first().focus()
        elif tries:
            self.call_after_refresh(self._focus_approval, tries - 1)

    # ------------------------------------------------------------------ what the person does

    def available_actions(self, target: Widget | None) -> list[Action]:
        session = self.session
        source = session.source
        actions: list[Action] = []
        asking = session.chat.asking()
        count = len(session.chat.turns)

        def blocked() -> str:
            return t("actions.busy") if session.chat.busy else ""

        def idle() -> str:
            if count != len(session.chat.turns):
                return t("actions.gone")
            return "" if session.chat.busy else t("actions.idle")

        if isinstance(target, ComposerInput):
            def submit() -> None:
                if session.send(target.text):
                    target.composer.clear()

            def recall() -> None:
                target.load_text(session.history[-1])
                target.move_cursor(target.document.end)

            actions.extend([
                Action(t("actions.send"), "Enter", submit, "actions.item",
                       lambda: blocked() or ("" if target.text.strip() else t("actions.blank"))),
                Action(t("actions.line"), "Ctrl+J", lambda: target.replace("\n", *target.selection, maintain_selection_offset=False),
                       "actions.item", blocked),
                Action(t("actions.recall"), "Up", recall, "actions.item",
                       lambda: blocked() or ("" if session.history and not target.text else t("actions.no_history"))),
            ])
        elif isinstance(target, Conversation):
            position = target.selected
            actions.extend([
                Action(t("actions.fold"), "Enter", lambda: session.replace(toggled(session.chat, position)),
                       "actions.item", lambda: "" if position in foldable(session.chat) else t("actions.gone")),
                Action(t("actions.latest"), "End", target.action_latest, "actions.item"),
            ])

        for label, key, answer in (("agent.allow_once", "y", "once"), ("agent.allow_always", "a", "always"), ("agent.deny", "n", "deny")):
            actions.append(Action(t(label), key, lambda choice=answer: session.answer(asking.id, choice),
                                  "actions.item" if isinstance(target, Approval) else "actions.page",
                                  lambda: "" if asking and count == len(session.chat.turns) and session.chat.asking() == asking
                                  else t("actions.no_approval")))
        actions.append(Action(t("actions.stop"), "Esc", session.stop, "actions.page", idle))
        if isinstance(source, DemoAgent):
            actions.extend([
                Action(t("actions.fail"), "", lambda: source.fail(t("actions.error")), "actions.page", idle),
                Action(t("actions.resume"), "", source.resume, "actions.page",
                       lambda: "" if count == len(session.chat.turns) and session.chat.status in ("error", "stopped")
                       else t("actions.no_resume")),
            ])
        return actions

    @on(Composer.Submitted)
    def _send(self, event: Composer.Submitted) -> None:
        event.stop()
        if self.session.send(event.text):
            self.query_one(Composer).clear()

    @on(Composer.Stopped)
    @on(Conversation.Stopped)
    @on(Approval.Stopped)
    def _stop(self, event: object) -> None:
        self.session.stop()

    @on(Composer.Left)
    def _to_conversation(self) -> None:
        self.query_one(Conversation).focus()

    @on(Conversation.Left)
    def _to_composer(self) -> None:
        self._focus_composer()

    @on(Composer.Scrolled)
    def _scroll(self, event: Composer.Scrolled) -> None:
        conversation = self.query_one(Conversation)
        if event.pages < 0:
            conversation.scroll_page_up(animate=False)
        else:
            conversation.scroll_page_down(animate=False)

    @on(Conversation.Folded)
    def _fold(self, event: Conversation.Folded) -> None:
        self.session.replace(toggled(self.session.chat, event.position))

    @on(Approval.Answered)
    def _answer(self, event: Approval.Answered) -> None:
        event.stop()
        self.session.answer(event.approval.tool_id, event.answer)
