"""The window: its title, the navigation pane and the pages, with the mouse and with the keyboard."""

from __future__ import annotations

import os
import subprocess
import sys
from collections.abc import Callable
from pathlib import Path

from conftest import click, find, focus, page, press, settle, wait_until
from PySide6.QtCore import QPointF, Qt
from PySide6.QtQuickControls2 import QQuickStyle
from PySide6.QtTest import QTest

from bodyshell import APP_NAME, CONFIG_DIR_VARIABLE
from bodyshell.app import FALLBACK_STYLE, STYLE, Running
from bodyshell.i18n import catalogue
from bodyshell.pages import PAGES
from bodyshell.settings import load

OpenApp = Callable[..., Running]

# What a fresh Python runs to say which style the app's window takes.
STYLE_OF_A_LAUNCH = """
from PySide6.QtQuickControls2 import QQuickStyle
from bodyshell.app import launch
running = launch()
print(QQuickStyle.name())
running.close()
"""


def test_the_window_opens_on_the_home_page(open_app: OpenApp) -> None:
    app = open_app()
    assert app.window.isVisible()
    assert app.window.title() == APP_NAME
    assert app.shell.page == "home"
    assert find(app.window, "nav-name").property("text") == APP_NAME
    assert find(page(app.window, "home"), "page-title").property("text") == f"Welcome to {APP_NAME}"


def test_the_pane_has_a_row_for_every_page(open_app: OpenApp) -> None:
    app = open_app()
    assert [entry.key for entry in PAGES][:2] == ["home", "appearance"] and PAGES[-1].key == "about"
    for entry in PAGES:
        assert find(app.window, f"nav-{entry.key}").property("text") == catalogue("en")[entry.title]
        loaded = page(app.window, entry.key)
        assert loaded.property("item") is not None, f"{entry.source} did not load"
        assert find(loaded, "page-title").property("text")


def test_only_the_current_page_shows(open_app: OpenApp) -> None:
    app = open_app()
    for entry in PAGES:
        app.shell.page = entry.key
        wait_until(page(app.window, entry.key).isVisible, f"the {entry.key} page")
        assert [other.key for other in PAGES if page(app.window, other.key).isVisible()] == [entry.key]


def test_a_click_on_a_row_opens_its_page(open_app: OpenApp) -> None:
    app = open_app()
    click(app.window, find(app.window, "nav-about"))
    wait_until(lambda: app.shell.page == "about", "the About page")
    wait_until(page(app.window, "about").isVisible)
    assert find(page(app.window, "about"), "about-name").property("text") == APP_NAME


def test_the_keyboard_opens_a_page(open_app: OpenApp) -> None:
    app = open_app()
    second, third = PAGES[1].key, PAGES[2].key
    focus(find(app.window, "nav-home"))
    press(app.window, Qt.Key.Key_Down)
    wait_until(find(app.window, f"nav-{second}").hasActiveFocus, "the focus on the second row")
    press(app.window, Qt.Key.Key_Return)
    wait_until(lambda: app.shell.page == second, "the second page")
    press(app.window, Qt.Key.Key_Tab)
    wait_until(find(app.window, f"nav-{third}").hasActiveFocus, "the focus on the third row")
    press(app.window, Qt.Key.Key_Space)
    wait_until(lambda: app.shell.page == third, "the third page")
    press(app.window, Qt.Key.Key_Up)
    wait_until(find(app.window, f"nav-{second}").hasActiveFocus, "the focus back on the second row")


def test_the_arrows_stay_among_the_rows_of_the_pane(open_app: OpenApp) -> None:
    app = open_app()
    first, last = find(app.window, f"nav-{PAGES[0].key}"), find(app.window, f"nav-{PAGES[-1].key}")
    focus(first)
    press(app.window, Qt.Key.Key_Up)  # the fold button is before it: not a row
    assert first.hasActiveFocus()
    for _ in PAGES[1:]:
        press(app.window, Qt.Key.Key_Down)
    assert last.hasActiveFocus()
    press(app.window, Qt.Key.Key_Down)  # the page's controls come after it: not rows
    assert last.hasActiveFocus()
    assert app.shell.page == "home", "moving the focus opens nothing"


def test_a_button_of_the_home_page_opens_appearance(open_app: OpenApp) -> None:
    app = open_app()
    click(app.window, find(app.window, "home-appearance"))
    wait_until(lambda: app.shell.page == "appearance", "the Appearance page")


def test_the_pane_folds_with_its_button_and_with_ctrl_b(open_app: OpenApp, environment: Path) -> None:
    app = open_app()
    pane = find(app.window, "nav-pane")
    name = find(app.window, "nav-name")
    unfolded = pane.width()
    assert name.isVisible()

    click(app.window, find(app.window, "nav-fold"))
    wait_until(lambda: app.shell.navFolded and pane.width() <= 56, "the pane folded")
    assert not name.isVisible()
    assert find(app.window, "nav-home").width() <= 40  # the icon alone
    assert load(environment / "settings.toml").nav_folded is True

    press(app.window, Qt.Key.Key_B, Qt.KeyboardModifier.ControlModifier)
    wait_until(lambda: not app.shell.navFolded and pane.width() == unfolded, "the pane unfolded")
    assert name.isVisible()
    assert load(environment / "settings.toml").nav_folded is False


def test_commands_and_spacing_keep_keyboard_focus(open_app: OpenApp, environment: Path) -> None:
    app = open_app(640, 440)
    device = QTest.createTouchDevice()
    for language in ("en", "fr"):
        app.shell.language = language
        home = find(app.window, "nav-home")
        focus(home)
        press(app.window, Qt.Key.Key_K, Qt.KeyboardModifier.ControlModifier)
        wait_until(lambda: app.window.activeFocusItem().objectName() == "command-search")
        press(app.window, Qt.Key.Key_Escape)
        wait_until(home.hasActiveFocus)

        button = find(app.window, "commands")
        settle(app.window)
        point = button.mapToScene(QPointF(button.width() / 2, button.height() / 2)).toPoint()
        QTest.touchEvent(app.window, device).press(0, point, app.window).commit()
        QTest.touchEvent(app.window, device).release(0, point, app.window).commit()
        wait_until(lambda: app.window.activeFocusItem().objectName() == "command-search")
        press(app.window, Qt.Key.Key_A)
        press(app.window, Qt.Key.Key_P)
        press(app.window, Qt.Key.Key_Return)
        wait_until(lambda: app.shell.page == "appearance")

        for name in ("compact", "reduce-motion"):
            toggle = find(app.window, name)
            focus(toggle)
            press(app.window, Qt.Key.Key_Space)
            app.shell.themeMode = "dark" if language == "en" else "light"
            assert toggle.hasActiveFocus()
            settle(app.window)
            assert 0 <= toggle.mapToScene(QPointF(0, 0)).y() < app.window.height()
            assert not find(page(app.window, "appearance"), "page-title").property("truncated")
        saved = load(environment / "settings.toml")
        assert saved.compact == saved.reduce_motion == (language == "en")
        app.shell.page = "home"


def test_the_fold_button_answers_the_keyboard(open_app: OpenApp) -> None:
    app = open_app()
    focus(find(app.window, "nav-fold"))
    press(app.window, Qt.Key.Key_Space)
    wait_until(lambda: app.shell.navFolded, "the pane folded")
    press(app.window, Qt.Key.Key_Return)
    wait_until(lambda: not app.shell.navFolded, "the pane unfolded")


def test_a_control_that_takes_the_focus_is_scrolled_into_view(open_app: OpenApp) -> None:
    app = open_app(900, 440)
    app.shell.page = "appearance"
    restore = find(app.window, "restore")
    wait_until(restore.isVisible)
    focus(restore)
    wait_until(lambda: restore.mapToScene(QPointF(0, restore.height())).y() <= app.window.height(), "the button in view")
    assert restore.mapToScene(QPointF(0, 0)).y() >= 0


def test_the_controls_take_the_apps_style(open_app: OpenApp) -> None:
    open_app()
    assert (STYLE, FALLBACK_STYLE) == ("AppStyle", "Fusion")
    assert QQuickStyle.name() == STYLE


def test_the_style_does_not_depend_on_the_desktop(tmp_path: Path) -> None:
    # Some desktops name a style of their own in this variable; the Qt of the app does not have it.
    environment = {**os.environ, "QT_QUICK_CONTROLS_STYLE": "org.kde.desktop", CONFIG_DIR_VARIABLE: str(tmp_path)}
    result = subprocess.run(
        [sys.executable, "-c", STYLE_OF_A_LAUNCH], env=environment, capture_output=True, text=True, timeout=120
    )
    assert result.returncode == 0, result.stderr
    assert result.stdout.strip() == STYLE
    assert ".qml" not in result.stderr, result.stderr


def test_the_app_closes_and_opens_again(open_app: OpenApp) -> None:
    first = open_app()
    first.window.close()
    wait_until(lambda: not first.window.isVisible(), "the window closed")
    second = open_app()
    assert second.window.isVisible() and second.window.title() == APP_NAME
