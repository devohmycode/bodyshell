"""The registry's items, every one added and set up as the base item's docs say: each component mounts, draws and
answers its keys, dark and light, in truecolor and in 16 colours, with Unicode and ASCII symbols, in English and in
French, with no key shown in place of its text; both catalogues hold the same texts, every one the code asks for.

scripts/test-native-registry.sh copies this file into the tests of each project, @PACKAGE@ replaced by the name of its
package. The tests run without pytest-asyncio, which a project made otherwise may not have.
"""

from __future__ import annotations

import asyncio
import itertools
import re
import string
from collections.abc import Callable, Coroutine, Sequence
from pathlib import Path
from typing import Any

import pytest
from textual.app import App, ComposeResult
from textual.filter import LineFilter
from textual.pilot import Pilot
from textual.widgets import Static, Tabs
from textual.widgets.option_list import Option

import @PACKAGE@
from @PACKAGE@ import i18n, symbols, theme
from @PACKAGE@.agents import STYLESHEET as AGENT_STYLESHEET
from @PACKAGE@.agents import Approval, Composer, Conversation, StatusLine
from @PACKAGE@.agents.clock import ManualClock
from @PACKAGE@.agents.composer import ComposerInput
from @PACKAGE@.agents.demo import DemoAgent
from @PACKAGE@.agents.session import AgentSession
from @PACKAGE@.components import (
    STYLESHEET,
    ActionButton,
    CheckBox,
    Choice,
    ConfirmDialog,
    Dropdown,
    ProgressBar,
    SelectList,
    Spinner,
    TabPane,
    TabView,
    Table,
    TextField,
    toast,
)
from @PACKAGE@.components.dropdown import DropdownList

pytestmark = pytest.mark.filterwarnings("error")

PACKAGE = Path(@PACKAGE@.__file__).parent
SOURCES = "\n".join(path.read_text(encoding="utf-8") for path in PACKAGE.rglob("*.py"))
ASKED = re.compile(r"""\bt\(\s*["'](\w+\.[\w.]+)["']""")
KEY_SHOWN = re.compile(r"\b(?:agent|hint)\.[a-z_]+")

SETUPS = list(itertools.product(["dark", "light"], [False, True], [False, True], ["en", "fr"]))
"""Mode, 16 colours, ASCII, language."""
SETUP_IDS = [f"{mode}-{'ansi' if ansi else 'truecolor'}-{'ascii' if ascii else 'unicode'}-{language}" for mode, ansi, ascii, language in SETUPS]


def fields(text: str) -> set[str]:
    return {name for _, name, _, _ in string.Formatter().parse(text) if name}


def run(test: Callable[[], Coroutine[Any, Any, None]], language: str) -> None:
    """Runs an async test in the language, then puts back what the base keeps for the whole process."""
    i18n.set_language(language)
    try:
        asyncio.run(test())
    finally:
        i18n.set_language("en")
        symbols.use_scrollbar_symbols(symbols.UNICODE)


class Harness(App[None]):
    """An app set up as the base item's docs say: the themes, the stylesheets, the symbols and their class."""

    CSS_PATH = [STYLESHEET, AGENT_STYLESHEET]

    def __init__(self, mode: str, ansi: bool, ascii: bool) -> None:
        super().__init__(ansi_color=True if ansi else None)
        self.symbols = symbols.ASCII if ascii else symbols.UNICODE
        for made in theme.all_themes():
            self.register_theme(made)
        self.theme = theme.theme_name(mode, ansi)
        self.set_class(ascii, "-ascii")
        symbols.use_scrollbar_symbols(self.symbols)
        self.reverse = theme.ReverseSelection() if ansi else None

    def get_line_filters(self) -> Sequence[LineFilter]:
        return [*([self.reverse] if self.reverse else []), *super().get_line_filters()]

    def screen_text(self) -> str:
        return "\n".join(strip.text for strip in self.screen._compositor.render_strips())


async def wait_for(pilot: Pilot[None], condition: Callable[[], object], seconds: float = 5.0) -> bool:
    """Lets the app run until `condition()` holds, `seconds` at most: a busy machine may take more than one frame."""
    for _ in range(int(seconds / 0.02)):
        if condition():
            return True
        await pilot.pause(0.02)
    return bool(condition())


def check_screen(app: Harness, ascii: bool, boxes: bool = True) -> None:
    text = app.screen_text()
    assert text.strip(), "nothing drawn"
    assert KEY_SHOWN.findall(text) == [], "a key shown in place of its text"
    if boxes:
        # The components' boxes: Unicode lines, or + - | in ASCII.
        assert ("┌" in text) is not ascii


# ---------------------------------------------------------------------------------------------------- the catalogues


def test_both_catalogues_hold_the_same_texts() -> None:
    english, french = i18n.catalogue("en"), i18n.catalogue("fr")
    assert sorted(set(english) ^ set(french)) == []
    for key in english:
        assert english[key].strip() and french[key].strip(), key
        assert fields(english[key]) == fields(french[key]), key


def test_every_text_the_code_asks_for_is_there() -> None:
    hints = {key for widget in (SelectList, Table, TextField, CheckBox, Choice, Dropdown, DropdownList, ActionButton, TabView) for _, key in widget.HINTS}
    asked = set(ASKED.findall(SOURCES)) | hints
    assert sorted(asked - set(i18n.catalogue("en"))) == []


def test_every_text_of_the_catalogues_is_asked_for() -> None:
    assert [key for key in i18n.catalogue("en") if f'"{key}"' not in SOURCES and f"'{key}'" not in SOURCES] == []


# ---------------------------------------------------------------------------------------------------- the base components


class BaseComponents(Harness):
    def compose(self) -> ComposeResult:
        yield SelectList(Option("Inbox", id="inbox"), Option("Drafts", id="drafts"), id="list")
        yield Table(id="table")
        yield TextField(placeholder="Type something", id="field")
        yield CheckBox("Send me a summary", id="checkbox")
        with TabView(id="tabs"):
            with TabPane("General", id="general"):
                yield Static("General")
            with TabPane("Files", id="files"):
                yield Static("Files")
        yield Choice([("dark", "Dark"), ("light", "Light")], id="choice")
        yield Dropdown([("en", "English"), ("fr", "Français")], id="dropdown")
        yield ActionButton("Press", id="button")
        yield ProgressBar(id="progress")
        yield Spinner("Working", id="spinner")

    def on_mount(self) -> None:
        table = self.query_one(Table)
        table.add_columns("Name", "Size")
        table.add_row("notes.txt", "2 KB")
        self.query_one(ProgressBar).progress = 0.6
        self.query_one(Spinner).spinning = True


async def press(pilot: Pilot[None], widget: Any, *keys: str) -> None:
    widget.focus()
    await pilot.pause()
    await pilot.press(*keys)
    await pilot.pause()


@pytest.mark.parametrize(("mode", "ansi", "ascii", "language"), SETUPS, ids=SETUP_IDS)
def test_the_base_components(mode: str, ansi: bool, ascii: bool, language: str) -> None:
    async def test() -> None:
        app = BaseComponents(mode, ansi, ascii)
        async with app.run_test(size=(100, 60), notifications=True) as pilot:
            await pilot.pause()
            for widget in (SelectList, Table, TextField, CheckBox, Choice, Dropdown, ActionButton, TabView):
                for _, key in widget.HINTS:
                    assert i18n.t(key) != key, key
            checkbox, choice, dropdown, field = app.query_one(CheckBox), app.query_one(Choice), app.query_one(Dropdown), app.query_one(TextField)
            await press(pilot, app.query_one(SelectList), "down")
            assert app.query_one(SelectList).highlighted == 1
            await press(pilot, checkbox, "enter")
            assert checkbox.value
            await press(pilot, choice, "right")
            assert choice.value == "light"
            await press(pilot, dropdown, "enter", "down", "enter")
            assert dropdown.value == "fr"
            await press(pilot, field, "h", "i")
            assert field.value == "hi"
            await press(pilot, app.query_one(TabView).query_one(Tabs), "right")
            assert app.query_one(TabView).active == "files"
            check_screen(app, ascii)

            answers: list[bool | None] = []
            app.push_screen(ConfirmDialog("Delete the draft?", "It goes for good.", "Delete", "Keep it"), answers.append)
            assert await wait_for(pilot, lambda: "Delete the draft?" in app.screen_text())
            await pilot.press("escape")
            assert await wait_for(pilot, lambda: answers == [False])

            toast(app.screen, "The task is done.")
            assert await wait_for(pilot, lambda: [n.message for n in app._notifications] == ["The task is done."])

    run(test, language)


# ---------------------------------------------------------------------------------------------------- the agent components


class AgentComponents(Harness):
    """The demo's exchange drawn by the conversation, the composer and the status line, as an Agent page would."""

    def __init__(self, mode: str, ansi: bool, ascii: bool) -> None:
        super().__init__(mode, ansi, ascii)
        self.clock = ManualClock()
        self.session = AgentSession(DemoAgent(self.clock), self.clock)

    def compose(self) -> ComposeResult:
        yield Conversation(id="conversation")
        yield Composer(id="composer")
        yield StatusLine(id="status")

    def on_mount(self) -> None:
        self.session.on_change = self.draw
        self.draw()

    def draw(self) -> None:
        chat = self.session.chat
        self.query_one(Conversation).show(chat, self.clock.now())
        self.query_one(Composer).set_state(chat.busy, chat.asking() is not None)
        self.query_one(StatusLine).show(self.session.source.model, chat.used, chat.limit, chat.status)

    def on_composer_submitted(self, message: Composer.Submitted) -> None:
        if self.session.send(message.text):
            self.query_one(Composer).clear()

    def on_approval_answered(self, message: Approval.Answered) -> None:
        self.session.answer(message.approval.tool_id, message.answer)


def hint_labels(widget: Any) -> list[str]:
    return [label for _, label, _ in widget.status_hints()]


@pytest.mark.parametrize(("mode", "ansi", "ascii", "language"), SETUPS, ids=SETUP_IDS)
def test_the_agent_components(mode: str, ansi: bool, ascii: bool, language: str) -> None:
    async def test() -> None:
        app = AgentComponents(mode, ansi, ascii)
        async with app.run_test(size=(100, 60)) as pilot:
            app.query_one(ComposerInput).focus()
            await pilot.pause()
            await pilot.press(*"Rename", "enter")
            await pilot.pause()
            assert app.session.history == ["Rename"]
            app.clock.advance(60)
            assert await wait_for(pilot, lambda: app.query(Approval))
            approval = app.query_one(Approval)
            assert KEY_SHOWN.findall(" ".join(hint_labels(approval))) == []
            assert KEY_SHOWN.findall(" ".join(hint_labels(app.query_one(ComposerInput)))) == []
            check_screen(app, ascii)
            approval.focus()
            await pilot.pause()
            await pilot.press("y")
            await pilot.pause()
            app.clock.advance(60)
            assert await wait_for(pilot, lambda: app.session.chat.status == "ready" and not app.query(Approval))
            app.query_one(Conversation).focus()
            await pilot.pause()
            assert KEY_SHOWN.findall(" ".join(hint_labels(app.query_one(Conversation)))) == []
            check_screen(app, ascii, boxes=False)

    run(test, language)
