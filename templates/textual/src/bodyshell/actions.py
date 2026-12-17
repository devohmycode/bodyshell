"""Keyboard action list. Keep the original target and recheck availability on Enter."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import ClassVar

from rich.cells import set_cell_size
from rich.text import Text
from textual import on
from textual.binding import Binding, BindingType
from textual.containers import Vertical
from textual.screen import ModalScreen
from textual.widgets import Input, Static

from .i18n import t


@dataclass(frozen=True)
class Action:
    label: str
    key: str
    run: Callable
    scope: str = "actions.app"
    reason: Callable[[], str] = lambda: ""
    keywords: str = ""


class Actions(ModalScreen[Action | None]):
    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("escape", "dismiss", priority=True),
        Binding("up", "move(-1)", priority=True),
        Binding("down", "move(1)", priority=True),
        Binding("enter", "choose", priority=True),
        Binding("ctrl+c", "app.quit", priority=True),
    ]
    DEFAULT_CSS = """
    Actions { align: center middle; background: $background 60%; }
    Actions:ansi { background: transparent; }
    Actions > Vertical {
        width: 74; height: auto; max-width: 100%; max-height: 100%;
        border: ascii $accent; background: $surface; padding: 0 1;
    }
    Actions Static { height: auto; }
    """

    def __init__(self, actions: list[Action]) -> None:
        super().__init__()
        self.actions = actions
        self.matches = actions
        self.index = 0

    def compose(self):
        with Vertical():
            yield Input(placeholder=t("actions.search"))
            yield Static(id="choices")
            yield Static(id="reason")
            yield Static(t("actions.keys"))

    def on_mount(self) -> None:
        self.query_one(Input).focus()
        self.call_after_refresh(self.draw_actions)

    def on_resize(self) -> None:
        if self.is_mounted:
            self.call_after_refresh(self.draw_actions)

    @on(Input.Changed)
    def search(self, event: Input.Changed) -> None:
        words = event.value.casefold().split()
        self.matches = [action for action in self.actions
                        if all(word in f"{action.label} {action.keywords}".casefold() for word in words)]
        self.index = 0
        self.draw_actions()

    def action_move(self, step: int) -> None:
        if self.matches:
            self.index = (self.index + step) % len(self.matches)
            self.draw_actions()

    def action_choose(self) -> None:
        if self.matches:
            selected = self.matches[self.index]
            if selected.reason():
                self.draw_actions()
            else:
                self.dismiss(selected)

    def draw_actions(self) -> None:
        choices = self.query_one("#choices", Static)
        wide = self.size.width >= 120 and self.size.height >= 40
        rows = 16 if wide else 8
        start = max(0, self.index - rows + 1)
        # On mount the empty list can still have zero width. The dialog reserves
        # one cell per side for the border and one for the padding.
        width = max(20, min(self.app.size.width, 74) - 4)
        output = Text(str(len(self.matches)) if self.matches else t("actions.empty"))
        previous = ""
        for index, action in enumerate(self.matches[start:start + rows], start):
            if wide and action.scope != previous:
                output.append("\n" + t(action.scope), style="bold")
                previous = action.scope
            unavailable = action.reason()
            label = ("> " if self.index == index else "  ") + action.label
            if unavailable:
                label += " (" + t("actions.unavailable") + ")"
            output.append("\n" + set_cell_size(label, width - len(action.key)) + action.key,
                          style="reverse" if self.index == index else "dim" if unavailable else "")
        choices.update(output)
        detail = ""
        if self.matches:
            selected = self.matches[self.index]
            detail = " - ".join(filter(None, (t(selected.scope), selected.label, selected.reason())))
        self.query_one("#reason", Static).update(Text(detail))
