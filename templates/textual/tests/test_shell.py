"""The shell of docs/tui-shell.md: layout at 80 x 24 and 120 x 40, keys, pane, resizing."""

from __future__ import annotations

from pathlib import Path

from conftest import screen_lines, screen_text
from textual.widgets import ContentSwitcher

from bodyshell import APP_MARK, APP_NAME
from bodyshell.actions import Actions
from bodyshell.app import ShellApp, pane_width
from bodyshell.pages import PAGES
from bodyshell.settings import load
from bodyshell.shell import HelpScreen, NavList, StatusBar


def number_of(page_id: str) -> str:
    """The number key that opens a page."""
    return str([p for p, _ in PAGES].index(page_id) + 1)


async def test_action_search_filters_by_keyword_and_executes_the_selected_page():
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("ctrl+p", "o", "p", "e", "n", "space", "a", "b")
        assert isinstance(app.screen, Actions)
        assert [action.label for action in app.screen.matches] == ["About"]
        await pilot.press("enter")
        assert app.page_id == "about"
        await pilot.press("ctrl+p", "t", "h", "e", "m", "e", "enter")
        assert app.settings.theme == "light"


async def test_the_shell_fits_in_80_by_24() -> None:
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.pause()
        lines = screen_lines(app)
        assert len(lines) == 24
        assert all(len(line) == 80 for line in lines)
        assert lines[0].startswith(f" {APP_MARK} {APP_NAME}  ›  Home")
        assert lines[0].rstrip().endswith("dark · English")
        assert lines[1].startswith("┌─ Pages ")
        assert lines[22].startswith("└")
        assert lines[23].startswith(" ↑↓ move  Enter open  Tab focus  Ctrl+B pane  ? help  q quit")
        assert f"Welcome to {APP_NAME}" in lines[3]
        assert "Getting started" in screen_text(app)
        # The whole Home page holds in the content area: nothing to scroll.
        assert app.query_one("#home").max_scroll_y == 0


async def test_the_pages_are_listed_in_the_pane_the_current_one_marked() -> None:
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.pause()
        pane = [line[1:19] for line in screen_lines(app)[3 : 3 + len(PAGES)]]
        assert pane[0].startswith(" ▸ Home")
        assert pane[-1].startswith("   About")


async def test_the_shell_at_120_by_40_on_the_appearance_page() -> None:
    app = ShellApp()
    async with app.run_test(size=(120, 40)) as pilot:
        await pilot.press(number_of("appearance"))
        await pilot.pause()
        lines = screen_lines(app)
        assert len(lines) == 40
        assert "Appearance" in lines[0]
        assert lines[0].rstrip().endswith("dark · English · truecolor")
        assert lines[1].startswith("┌─ Pages ───") and lines[1][25] == "┐"
        assert app.query_one("#pane").outer_size.width == 26
        text = screen_text(app)
        for label in ("Theme", "Language", "Symbols", "Colours", "Settings file", "[ Restore the defaults ]"):
            assert label in text
        assert "truecolor (from COLORTERM)" in text


def test_the_pane_is_20_columns_at_80_and_26_at_120() -> None:
    assert pane_width(80) == 20
    assert pane_width(120) == 26
    assert pane_width(60) == 20
    assert pane_width(200) == 26


async def test_number_keys_open_the_pages() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        for number, (page_id, _) in enumerate(PAGES, start=1):
            # From the pane: a page may take the focus when it opens, where digits are text.
            app.query_one(NavList).focus()
            await pilot.press(str(number))
            assert app.query_one(ContentSwitcher).current == page_id
        app.query_one(NavList).focus()
        await pilot.press("9")  # no page with this number: nothing happens
        assert app.query_one(ContentSwitcher).current == PAGES[-1][0]


async def test_arrows_and_enter_open_a_page_from_the_pane() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press("down", "enter")
        assert app.page_id == PAGES[1][0]
        app.query_one(NavList).focus()  # a page may take the focus when it opens
        await pilot.press("j", "j", "k", "space")
        assert app.page_id == PAGES[2][0]
        assert isinstance(app.focused, NavList)


async def test_a_click_opens_a_page() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.click(NavList, offset=(4, 1 + len(PAGES) - 1))
        await pilot.pause()
        assert app.page_id == "about"


async def test_tab_goes_to_the_content_and_escape_back_to_the_pane() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(number_of("appearance"), "tab")
        assert app.focused is not None and app.focused.id == "theme"
        await pilot.press("down")  # the next setting
        assert app.focused.id == "language"
        await pilot.press("up")
        assert app.focused.id == "theme"
        await pilot.press("escape")
        assert isinstance(app.focused, NavList)
        await pilot.press("shift+tab")
        assert app.focused is not None and app.focused.id == "restore"


async def test_a_page_without_controls_scrolls_with_the_arrows() -> None:
    app = ShellApp()
    async with app.run_test(size=(70, 20)) as pilot:
        await pilot.press(number_of("about"), "tab")
        page = app.query_one("#about")
        assert app.focused is page
        await pilot.press("down", "down")
        assert page.scroll_y == min(2, page.max_scroll_y)


async def test_the_status_bar_follows_the_focus() -> None:
    app = ShellApp()
    async with app.run_test(size=(120, 40)) as pilot:
        await pilot.pause()
        assert "Enter open" in screen_lines(app)[-1]
        await pilot.press(number_of("appearance"), "tab")
        await pilot.pause()
        assert screen_lines(app)[-1].startswith(" ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+B pane")


def test_the_status_bar_drops_the_least_important_keys_first() -> None:
    hints = (("↑↓", "move", 7), ("Tab", "focus", 3), ("Ctrl+B", "pane", 1), ("?", "help", 9), ("q", "quit", 8))
    assert [h[0] for h in StatusBar.fit(hints, 200)] == ["↑↓", "Tab", "Ctrl+B", "?", "q"]
    assert [h[0] for h in StatusBar.fit(hints, 40)] == ["↑↓", "Tab", "?", "q"]


async def test_ctrl_b_folds_and_unfolds_the_pane_and_keeps_it(environment: Path) -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press("ctrl+b")
        assert not app.query_one("#pane").display
        assert load(environment / "settings.toml").pane is False
        await pilot.press("ctrl+b")
        assert app.query_one("#pane").display
        assert load(environment / "settings.toml").pane is True


async def test_the_pane_folds_below_70_columns_and_comes_back() -> None:
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.resize_terminal(65, 24)
        await pilot.pause()
        assert not app.query_one("#pane").display
        await pilot.resize_terminal(80, 24)
        await pilot.pause()
        assert app.query_one("#pane").display


async def test_a_pane_folded_by_the_user_stays_folded_when_the_terminal_widens() -> None:
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("ctrl+b")
        await pilot.resize_terminal(65, 24)
        await pilot.resize_terminal(100, 30)
        await pilot.pause()
        assert not app.query_one("#pane").display


async def test_below_60_by_20_only_the_notice_shows() -> None:
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.resize_terminal(59, 24)
        await pilot.pause()
        text = screen_text(app)
        assert "The terminal is too small (60 × 20 at least)" in text
        assert "Pages" not in text
        await pilot.resize_terminal(60, 20)
        await pilot.pause()
        assert "too small" not in screen_text(app)
        assert len(screen_lines(app)) == 20


async def test_question_mark_opens_the_help_and_escape_closes_it() -> None:
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press("question_mark")
        await pilot.pause()
        assert isinstance(app.screen, HelpScreen)
        actions = [str(row.render()) for row in app.screen.query(".help-action")]
        assert "Fold or unfold the navigation pane" in actions
        assert len(actions) == 10
        assert "Search actions" in actions
        await pilot.press("escape")
        assert not isinstance(app.screen, HelpScreen)
        assert isinstance(app.focused, NavList)


async def test_q_quits() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press("q")
        await pilot.pause()
    assert app.return_code == 0


async def test_ctrl_c_quits() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press("ctrl+c")
        await pilot.pause()
    assert app.return_code == 0
