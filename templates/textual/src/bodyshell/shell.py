"""The parts of the shell around the pages: header, navigation pane, status bar, help, "too small" notice."""

from __future__ import annotations

from typing import ClassVar

from textual.binding import Binding, BindingType
from textual.containers import Horizontal, Vertical
from textual.content import Content
from textual.reactive import reactive
from textual.screen import ModalScreen
from textual.widget import Widget
from textual.widgets import OptionList, Static

from . import APP_MARK, APP_NAME
from .i18n import t
from .symbols import symbols_of

Hint = tuple[str, str, int]
"""A key, what it does, and how much it matters: when the status bar is short, the least important go first."""


class Header(Widget):
    """One line: the app's mark and name, the page on screen, and on the right the state that matters at a glance."""

    COMPONENT_CLASSES: ClassVar[set[str]] = {"header--mark", "header--name", "header--crumb", "header--page", "header--state"}

    page_title: reactive[str] = reactive("")
    state: reactive[str] = reactive("")

    def render(self) -> Content:
        s = symbols_of(self)
        left = Content.assemble(
            " ",
            (APP_MARK, self.get_visual_style("header--mark")),
            " ",
            (APP_NAME, self.get_visual_style("header--name")),
            "  ",
            (s.crumb, self.get_visual_style("header--crumb")),
            "  ",
            (self.page_title, self.get_visual_style("header--page")),
        )
        right = f"{self.state} "
        gap = self.size.width - left.cell_length - len(right)
        if not self.state or gap < 2:
            return left
        return Content.assemble(left, " " * gap, (right, self.get_visual_style("header--state")))


class StatusBar(Widget):
    """One line: the keys that work where the focus is, as many as the width holds."""

    COMPONENT_CLASSES: ClassVar[set[str]] = {"status--key", "status--label"}

    hints: reactive[tuple[Hint, ...]] = reactive(tuple)

    @staticmethod
    def fit(hints: tuple[Hint, ...], width: int) -> list[Hint]:
        """The hints that hold in `width` columns, dropping the least important first, in their order."""
        kept = list(hints)

        def length(items: list[Hint]) -> int:
            return 1 + sum(len(k) + 1 + len(label) for k, label, _ in items) + 2 * max(0, len(items) - 1)

        while kept and length(kept) > width:
            kept.remove(min(kept, key=lambda h: h[2]))
        return kept

    def render(self) -> Content:
        key_style = self.get_visual_style("status--key")
        label_style = self.get_visual_style("status--label")
        pieces: list[object] = [" "]
        for i, (key, label, _) in enumerate(self.fit(self.hints, self.size.width)):
            if i:
                pieces.append("  ")
            pieces += [(key, key_style), " ", (label, label_style)]
        return Content.assemble(*pieces)  # type: ignore[arg-type]


class NavList(OptionList):
    """The pages of the navigation pane: ↑ ↓ (or k j) move, Enter, Space or a click opens the page."""

    BINDINGS: ClassVar[list[BindingType]] = [
        Binding("k", "cursor_up", show=False),
        Binding("j", "cursor_down", show=False),
        Binding("space", "select", show=False),
    ]


class HelpScreen(ModalScreen[None]):
    """Every key, in a dialog. Esc, ? or Enter closes it."""

    BINDINGS: ClassVar[list[BindingType]] = [Binding("escape,question_mark,enter", "dismiss", show=False)]

    def compose(self):
        s = symbols_of(self)
        rows = [
            (f"{s.up_down}, k j", t("help.move")),
            (s.left_right, t("help.change")),
            ("Enter, Space", t("help.enter")),
            ("Tab, Shift+Tab", t("help.tab")),
            ("1 ... 9" if s.name == "ascii" else "1 … 9", t("help.numbers")),
            ("Ctrl+B", t("help.pane")),
            ("Esc", t("help.escape")),
            ("?", t("help.help")),
            ("q, Ctrl+C", t("help.quit")),
            ("Ctrl+P", t("actions.search")),
        ]
        with Vertical(classes="dialog help"):
            yield Static(Content(t("help.title", app=APP_NAME)), classes="dialog-title")
            for keys, action in rows:
                with Horizontal(classes="help-row"):
                    yield Static(Content(keys), classes="help-keys")
                    yield Static(Content(action), classes="help-action")
            yield Static(Content(t("help.mouse")), classes="dialog-message help-mouse")
            yield Static(Content(t("help.close")), classes="hint")


class TooSmall(Static):
    """Shown alone when the terminal is smaller than the shell needs."""
