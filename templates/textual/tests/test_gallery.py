"""The Components page (module gallery): each base component is there and answers the keyboard."""

from __future__ import annotations

import pytest
from conftest import screen_lines, wait_for
from textual.widgets import Static, Tabs

from bodyshell.app import ShellApp
from bodyshell.components import ConfirmDialog, ProgressBar, Spinner, TabView, Table, TextField
from bodyshell.components import tabs as tabs_module
from bodyshell.pages import PAGES
from bodyshell.pages.components import ComponentsPage

pytestmark = pytest.mark.gallery

COMPONENTS = {
    "#gallery-list": "selectable list",
    "#gallery-table": "table",
    "#gallery-field": "text field",
    "#gallery-checkbox": "checkbox",
    "#gallery-tabs": "tabs",
    "#gallery-dialog": "dialog",
    "#gallery-progress": "progress bar",
    "#gallery-spinner": "spinner",
    "#gallery-toast": "notification",
}


def number() -> str:
    return str([p for p, _ in PAGES].index("components") + 1)


def text_of(app: ShellApp, selector: str) -> str:
    return str(app.query_one(selector, Static).render())


async def test_the_page_shows_the_nine_components() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(number())
        assert "Components" in screen_lines(app)[0]
        for selector in COMPONENTS:
            assert app.query(selector), COMPONENTS[selector]


async def test_list_and_table() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(number(), "tab")
        assert app.focused is not None and app.focused.id == "gallery-list"
        await pilot.press("j", "enter")
        assert text_of(app, "#list-picked") == "Picked: Drafts"
        await pilot.press("tab")
        assert isinstance(app.focused, Table)
        await pilot.press("j", "j")
        assert app.focused.cursor_row == 2


async def test_text_field_keeps_q_and_digits() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(number())
        app.query_one("#gallery-field").focus()
        await pilot.press("q", "1", "?", "enter")
        assert app.query_one(TextField).value == "q1?"
        assert text_of(app, "#field-echo") == "Submitted: q1?"
        assert app.return_code is None and app.page_id == "components"
        await pilot.pause()
        assert "Ctrl+C quit" in screen_lines(app)[-1]


async def test_checkbox_and_tabs() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(number())
        app.query_one("#gallery-checkbox").focus()
        await pilot.press("space")
        assert app.query_one("#gallery-checkbox").value  # type: ignore[attr-defined]
        await pilot.press("tab")
        assert isinstance(app.focused, Tabs)
        await pilot.press("right")
        assert app.query_one(TabView).active == "tab-files"


async def test_dialog_asks_and_answers() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(number())
        app.query_one("#gallery-dialog").focus()
        await pilot.press("enter")
        await pilot.pause()
        assert isinstance(app.screen, ConfirmDialog)
        await pilot.press("right", "enter")
        await pilot.pause()
        assert not isinstance(app.screen, ConfirmDialog)
        assert text_of(app, "#dialog-answer") == "Answer: delete."
        await pilot.press("enter")
        await pilot.pause()
        await pilot.press("escape")
        await pilot.pause()
        assert text_of(app, "#dialog-answer") == "Answer: keep it."


async def test_progress_bar_and_spinner(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(ComponentsPage, "TASK_INTERVAL", 0.02)
    app = ShellApp()
    async with app.run_test(notifications=True) as pilot:
        await pilot.press(number())
        app.query_one("#gallery-task").focus()
        await pilot.press("enter")
        assert await wait_for(pilot, lambda: app.query_one(ProgressBar).progress == 1.0 and app._notifications)
        assert [n.message for n in app._notifications] == ["The task is done."]
        app.query_one("#gallery-spin").focus()
        await pilot.press("space")
        spinner = app.query_one(Spinner)
        assert await wait_for(pilot, lambda: spinner.frame > 0)
        assert spinner.spinning
        await wait_for(pilot, lambda: not app.query_one("#gallery-spin").has_class("-active"))
        await pilot.press("enter")
        assert not spinner.spinning


async def test_notification_goes_away_by_itself(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(tabs_module, "TOAST_SECONDS", 1.0)
    app = ShellApp()
    async with app.run_test(notifications=True) as pilot:
        await pilot.press(number())
        app.query_one("#gallery-toast").focus()
        await pilot.pause()
        await pilot.press("enter")
        # Waits for the toast rather than for a fixed time: a busy machine can take more than one frame to show it.
        assert await wait_for(pilot, lambda: app._notifications)
        assert [n.message for n in app._notifications] == ["This notification goes away by itself."]
        assert await wait_for(pilot, lambda: not list(app._notifications), seconds=10)
