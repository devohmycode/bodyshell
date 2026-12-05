"""Each base component on its own, in a small app with the template's theme: how it renders and its keys."""

from __future__ import annotations

from collections.abc import Callable, Iterable

from textual.app import App, ComposeResult
from textual.binding import Binding
from textual.content import Content
from textual.message import Message
from textual.widget import Widget
from textual.widgets import Button, DataTable, OptionList, Static, Tabs
from textual.widgets.option_list import Option

from conftest import wait_for

from bodyshell.components import (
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
from bodyshell.symbols import ASCII, UNICODE, Symbols
from bodyshell.theme import all_themes


class Harness(App[None]):
    """One or a few components, the theme and the components' stylesheet, and `q` to quit as in the shell."""

    CSS_PATH = [STYLESHEET]
    BINDINGS = [Binding("q", "quit")]

    def __init__(self, make: Callable[[], Iterable[Widget]], symbols: Symbols = UNICODE) -> None:
        super().__init__()
        self.make = make
        self.symbols = symbols
        self.messages: list[Message] = []
        for theme in all_themes():
            self.register_theme(theme)
        self.theme = "shell-dark"

    def compose(self) -> ComposeResult:
        yield from self.make()

    def on_mount(self) -> None:
        self.screen.focus_next()

    def on_check_box_changed(self, message: CheckBox.Changed) -> None:
        self.messages.append(message)

    def on_choice_changed(self, message: Choice.Changed) -> None:
        self.messages.append(message)

    def on_dropdown_changed(self, message: Dropdown.Changed) -> None:
        self.messages.append(message)

    def on_option_list_option_selected(self, message: OptionList.OptionSelected) -> None:
        self.messages.append(message)

    def on_data_table_row_selected(self, message: DataTable.RowSelected) -> None:
        self.messages.append(message)

    def on_button_pressed(self, message: Button.Pressed) -> None:
        self.messages.append(message)


def plain(widget: Widget) -> str:
    rendered = widget.render()
    return rendered.plain if isinstance(rendered, Content) else str(rendered)


async def test_selectable_list() -> None:
    app = Harness(lambda: [SelectList(*[Option(name, id=name) for name in ("one", "two", "three")], id="list")])
    async with app.run_test() as pilot:
        items = app.query_one(SelectList)
        assert items.highlighted == 0
        await pilot.press("down", "j")
        assert items.highlighted == 2
        await pilot.press("k", "enter")
        assert items.highlighted == 1
        await pilot.press("space")
        picked = [m for m in app.messages if isinstance(m, OptionList.OptionSelected)]
        assert [m.option.id for m in picked] == ["two", "two"]


async def test_table() -> None:
    def make() -> list[Widget]:
        return [Table(id="table")]

    app = Harness(make)
    async with app.run_test() as pilot:
        table = app.query_one(Table)
        table.add_columns("Name", "Size")
        for name in ("a.txt", "b.txt", "c.txt"):
            table.add_row(name, "1 KB", key=name)
        await pilot.pause()
        assert table.cursor_type == "row"
        await pilot.press("j", "down")
        assert table.cursor_row == 2
        await pilot.press("k", "enter")
        rows = [m for m in app.messages if isinstance(m, DataTable.RowSelected)]
        assert rows and rows[-1].row_key.value == "b.txt"


async def test_text_field_takes_every_printable_key() -> None:
    app = Harness(lambda: [TextField(placeholder="Type", id="field")])
    async with app.run_test() as pilot:
        await pilot.press("h", "i", "space", "q", "1")
        assert app.query_one(TextField).value == "hi q1"
        assert app.return_code is None  # q went into the field: the app still runs


async def test_checkbox() -> None:
    app = Harness(lambda: [CheckBox("Weekly summary", id="box")])
    async with app.run_test() as pilot:
        box = app.query_one(CheckBox)
        assert plain(box) == "[ ] Weekly summary"
        await pilot.press("space")
        assert box.value and plain(box) == "[✓] Weekly summary"
        await pilot.press("enter")
        assert not box.value
        await pilot.click(CheckBox)
        assert box.value
        assert [m.value for m in app.messages if isinstance(m, CheckBox.Changed)] == [True, False, True]


async def test_checkbox_in_ascii() -> None:
    app = Harness(lambda: [CheckBox("Weekly summary", value=True)], symbols=ASCII)
    async with app.run_test():
        assert plain(app.query_one(CheckBox)) == "[x] Weekly summary"


async def test_choice() -> None:
    app = Harness(lambda: [Choice([("system", "System"), ("dark", "Dark"), ("light", "Light")], "dark", id="choice")])
    async with app.run_test() as pilot:
        choice = app.query_one(Choice)
        assert plain(choice) == "( ) System   (•) Dark   ( ) Light"
        await pilot.press("right")
        assert choice.value == "light"
        await pilot.press("right")  # the last one: the arrows stop there
        assert choice.value == "light"
        await pilot.press("enter")  # Enter takes the next one, round to the first
        assert choice.value == "system"
        await pilot.press("left", "left")
        assert choice.value == "system"
        await pilot.click(Choice, offset=(14, 0))
        assert choice.value == "dark"
        assert [m.value for m in app.messages if isinstance(m, Choice.Changed)] == ["light", "system", "dark"]


async def test_choice_in_ascii() -> None:
    app = Harness(lambda: [Choice([("unicode", "Unicode"), ("ascii", "ASCII")], "ascii")], symbols=ASCII)
    async with app.run_test():
        assert plain(app.query_one(Choice)) == "( ) Unicode   (*) ASCII"


async def test_dropdown() -> None:
    app = Harness(lambda: [Dropdown([("system", "System"), ("en", "English"), ("fr", "Français")], "en", id="dropdown")])
    async with app.run_test() as pilot:
        dropdown = app.query_one(Dropdown)
        value = dropdown.query_one("DropdownValue")
        assert str(value.render()) == "[ English  ▾ ]"
        await pilot.press("right")
        assert dropdown.value == "fr"
        await pilot.press("enter")
        assert dropdown.expanded
        await pilot.press("up", "up", "enter")
        assert dropdown.value == "system" and not dropdown.expanded
        assert app.focused is dropdown
        await pilot.press("space", "escape")
        assert not dropdown.expanded and dropdown.value == "system"
        assert [m.value for m in app.messages if isinstance(m, Dropdown.Changed)] == ["fr", "system"]


class TabsHarness(Harness):
    def compose(self) -> ComposeResult:
        with TabView(id="tabs"):
            with TabPane("One", id="one"):
                yield Static("first")
            with TabPane("Two", id="two"):
                yield Static("second")


async def test_tabs() -> None:
    app = TabsHarness(list)
    async with app.run_test() as pilot:
        view = app.query_one(TabView)
        assert isinstance(app.focused, Tabs)
        assert view.active == "one"
        await pilot.press("right")
        assert view.active == "two"
        await pilot.press("left")
        assert view.active == "one"


async def test_confirmation_dialog() -> None:
    answers: list[bool | None] = []
    app = Harness(lambda: [ActionButton("Delete", id="open")])
    async with app.run_test() as pilot:
        app.push_screen(ConfirmDialog("Delete?", "It goes for good.", "Delete", "Keep"), answers.append)
        await pilot.pause()
        assert isinstance(app.focused, ActionButton) and app.focused.id == "cancel"
        await pilot.press("enter")
        app.push_screen(ConfirmDialog("Delete?", "It goes for good.", "Delete", "Keep"), answers.append)
        await pilot.pause()
        await pilot.press("right", "enter")
        app.push_screen(ConfirmDialog("Delete?", "It goes for good.", "Delete", "Keep"), answers.append)
        await pilot.pause()
        await pilot.press("escape")
        await pilot.pause()
        assert answers == [False, True, False]


async def test_action_button() -> None:
    app = Harness(lambda: [ActionButton("Restore the defaults", id="restore")])
    async with app.run_test() as pilot:
        button = app.query_one(ActionButton)
        assert str(button.render()) == "[ Restore the defaults ]"
        assert button.outer_size.width == len("[ Restore the defaults ]")
        await pilot.press("enter")
        # A pressed button stays down a moment and ignores keys meanwhile.
        assert await wait_for(pilot, lambda: not button.has_class("-active"))
        await pilot.press("space")
        assert await wait_for(pilot, lambda: len([m for m in app.messages if isinstance(m, Button.Pressed)]) == 2)


async def test_progress_bar() -> None:
    app = Harness(lambda: [ProgressBar(id="bar")])
    async with app.run_test(size=(26, 5)):
        bar = app.query_one(ProgressBar)
        bar.progress = 0.5
        assert plain(bar) == "██████████░░░░░░░░░░   50%"
        bar.progress = 2.0
        assert bar.progress == 1.0


async def test_progress_bar_in_ascii() -> None:
    app = Harness(lambda: [ProgressBar()], symbols=ASCII)
    async with app.run_test(size=(26, 5)):
        bar = app.query_one(ProgressBar)
        bar.progress = 0.5
        assert plain(bar) == "[#########---------]   50%"


async def test_spinner() -> None:
    app = Harness(lambda: [Spinner("Working", id="spinner")])
    async with app.run_test() as pilot:
        spinner = app.query_one(Spinner)
        assert plain(spinner) == "  Working"
        spinner.spinning = True
        assert await wait_for(pilot, lambda: spinner.frame > 0)
        assert plain(spinner)[0] in UNICODE.spinner
        spinner.spinning = False
        await pilot.pause()
        assert plain(spinner) == "  Working"


async def test_notification_goes_away_by_itself() -> None:
    app = Harness(lambda: [ActionButton("Notify")])
    async with app.run_test(notifications=True) as pilot:
        toast(app, "Saved.", seconds=1.0)
        assert await wait_for(pilot, lambda: app._notifications)
        assert [n.message for n in app._notifications] == ["Saved."]
        assert await wait_for(pilot, lambda: not list(app._notifications), seconds=10)
