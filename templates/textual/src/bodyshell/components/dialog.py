"""A dialog over the app that asks for a confirmation."""

from __future__ import annotations

from typing import ClassVar

from textual import on
from textual.binding import Binding, BindingType
from textual.containers import Horizontal, Vertical
from textual.content import Content
from textual.screen import ModalScreen
from textual.widgets import Button, Static

from .button import ActionButton


class ConfirmDialog(ModalScreen[bool]):
    """A question with two answers, over the app. ← → or Tab move between the buttons, Enter answers, Esc cancels.

    `push_screen(ConfirmDialog(...), callback)` calls back with True when the person confirms, False otherwise.
    """

    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("escape", "cancel", show=False),
        Binding("left", "app.focus_previous", show=False),
        Binding("right", "app.focus_next", show=False),
    ]

    def __init__(self, title: str, message: str, confirm: str, cancel: str, *, danger: bool = True) -> None:
        super().__init__()
        self.title_text = title
        self.message = message
        self.confirm_label = confirm
        self.cancel_label = cancel
        self.danger = danger

    def compose(self):
        with Vertical(classes="dialog"):
            yield Static(Content(self.title_text), classes="dialog-title")
            yield Static(Content(self.message), classes="dialog-message")
            with Horizontal(classes="dialog-buttons"):
                yield ActionButton(self.cancel_label, id="cancel")
                yield ActionButton(self.confirm_label, variant="error" if self.danger else "primary", id="confirm")

    def on_mount(self) -> None:
        # The answer that changes nothing has the focus first.
        self.query_one("#cancel", ActionButton).focus()

    @on(Button.Pressed)
    def _answered(self, event: Button.Pressed) -> None:
        event.stop()
        self.dismiss(event.button.id == "confirm")

    def action_cancel(self) -> None:
        self.dismiss(False)
