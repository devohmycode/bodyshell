"""The theme: the palette files, the contrast of what is written on them, the mode and the accent colour."""

from __future__ import annotations

import re
from collections.abc import Callable

import pytest
from conftest import click, find, focus, press, read, wait_until
from PySide6.QtCore import Qt
from PySide6.QtGui import QColor, QGuiApplication

from bodyshell import theme
from bodyshell.app import Running
from bodyshell.theme import ACCENTS, GROUNDS, READABLE, Theme, colours_of, contrast, palette, readable, text_on

OpenApp = Callable[..., Running]

# A text and what it stands on, as docs/tokens.md lists them: each pair reads in light and in dark.
PAIRS = [
    ("text", "background"),
    ("text", "surface"),
    ("text", "pane"),
    ("text", "control"),
    ("text-muted", "background"),
    ("text-muted", "surface"),
    ("text-muted", "pane"),
    ("accent", "background"),
    ("accent", "surface"),
    ("accent", "pane"),
    ("accent-text", "accent"),
    ("success", "surface"),
    ("warning", "surface"),
    ("danger", "surface"),
]


def test_both_palettes_name_the_same_colours() -> None:
    light, dark = palette("light"), palette("dark")
    assert list(light) == list(dark)
    for name in ("background", "surface", "text", "text-muted", "accent", "success", "warning", "danger", "border"):
        assert name in light, f"the palette lacks {name}"
    for colours in (light, dark):
        for name, value in colours.items():
            assert re.fullmatch(r"#[0-9a-f]{6}", value), f"{name}: {value} is not #rrggbb"


@pytest.mark.parametrize("mode", ["light", "dark"])
def test_every_text_reads_on_what_it_stands_on(mode: str) -> None:
    colours = colours_of(mode)
    for text, ground in PAIRS:
        assert contrast(colours[text], colours[ground]) >= READABLE, f"{text} on {ground} ({mode})"


@pytest.mark.parametrize("mode", ["light", "dark"])
def test_a_destructive_button_reads(mode: str) -> None:
    colours = colours_of(mode)
    assert colours["danger-text"] == text_on(colours["danger"])
    assert contrast(colours["danger-text"], colours["danger"]) >= READABLE, mode


def test_less_motion_is_asked_of_the_system(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(theme, "system_reduces_motion", lambda: True)
    assert Theme().reducedMotion is True
    monkeypatch.setattr(theme, "system_reduces_motion", lambda: False)
    assert Theme().reducedMotion is False


def test_contrast_is_the_one_of_wcag() -> None:
    assert contrast("#000000", "#ffffff") == pytest.approx(21.0)
    assert contrast("#ffffff", "#ffffff") == pytest.approx(1.0)
    assert contrast("#777777", "#ffffff") == pytest.approx(4.48, abs=0.01)


@pytest.mark.parametrize("mode", ["light", "dark"])
@pytest.mark.parametrize("accent", ACCENTS)
def test_every_suggested_accent_reads_in_both_modes(mode: str, accent: str) -> None:
    colours = colours_of(mode, accent)
    for ground in GROUNDS:
        assert contrast(colours["accent"], colours[ground]) >= READABLE, f"{accent} on {ground} ({mode})"
    assert contrast(colours["accent-text"], colours["accent"]) >= READABLE, f"text on {accent} ({mode})"


def test_a_chosen_accent_is_darkened_or_lightened_until_it_reads() -> None:
    light, dark = palette("light"), palette("dark")
    yellow = "#ffe000"
    on_light = readable(yellow, [light[ground] for ground in GROUNDS])
    assert on_light != yellow and all(contrast(on_light, light[ground]) >= READABLE for ground in GROUNDS)
    assert readable(yellow, [dark[ground] for ground in GROUNDS]) == yellow  # it already reads on dark
    navy = "#101060"
    on_dark = readable(navy, [dark[ground] for ground in GROUNDS])
    assert on_dark != navy and all(contrast(on_dark, dark[ground]) >= READABLE for ground in GROUNDS)
    assert text_on("#101060") == "#ffffff" and text_on("#ffe000") != "#ffffff"


def test_the_theme_follows_its_mode_and_its_accent() -> None:
    shown = Theme("light")
    assert not shown.dark and shown.background == QColor(palette("light")["background"])
    assert shown.accent == QColor(palette("light")["accent"]) == shown.ownAccent

    changes: list[bool] = []
    shown.changed.connect(lambda: changes.append(shown.dark))
    shown.apply("dark", "")
    assert changes == [True]
    assert shown.dark and shown.background == QColor(palette("dark")["background"])
    assert shown.text == QColor(palette("dark")["text"]) and shown.textMuted == QColor(palette("dark")["text-muted"])

    shown.apply("dark", "#a83271")
    assert len(changes) == 2
    assert shown.accent == QColor(colours_of("dark", "#a83271")["accent"]) != shown.ownAccent
    shown.apply("dark", "#a83271")
    assert len(changes) == 2, "nothing changed: no signal"


def test_system_follows_the_system(monkeypatch: pytest.MonkeyPatch) -> None:
    assert not Theme("system").dark
    monkeypatch.setattr(theme, "system_is_dark", lambda: True)
    assert Theme("system").dark
    assert not Theme("light").dark and Theme("dark").dark


def test_system_follows_the_device_while_the_app_runs(monkeypatch: pytest.MonkeyPatch) -> None:
    following, fixed = Theme("system"), Theme("light")
    assert not following.dark and not fixed.dark
    # The device turns dark: Qt tells it with this signal.
    monkeypatch.setattr(theme, "system_is_dark", lambda: True)
    QGuiApplication.styleHints().colorSchemeChanged.emit(Qt.ColorScheme.Dark)
    assert following.dark and following.background == QColor(palette("dark")["background"])
    assert not fixed.dark, "a chosen mode does not follow the device"


def test_the_window_and_its_controls_wear_the_theme(open_app: OpenApp) -> None:
    app = open_app()
    button = find(app.window, "home-appearance")

    def worn(mode: str, accent: str = "") -> bool:
        colours = colours_of(mode, accent)
        return (
            app.window.color() == QColor(colours["background"])
            and read(button, "palette.buttonText") == QColor(colours["text"])
            and read(button, "palette.button") == QColor(colours["control"])
            and read(button, "palette.highlight") == QColor(colours["accent"])
            and find(app.window, "nav-pane").property("color") == QColor(colours["pane"])
        )

    assert worn("light")
    app.shell.themeMode = "dark"
    wait_until(lambda: worn("dark"), "the dark colours on the window and its controls")
    app.shell.accentColor = "#a83271"
    wait_until(lambda: worn("dark", "#a83271"), "the accent on the controls")


def test_a_dialog_and_a_list_wear_the_theme_too(open_app: OpenApp) -> None:
    app = open_app()
    app.shell.page = "appearance"
    restore = find(app.window, "restore")
    wait_until(restore.isVisible)

    def dialog_wears(mode: str) -> None:
        colours = colours_of(mode)
        focus(restore)
        press(app.window, Qt.Key.Key_Space)
        wait_until(lambda: find(app.window, "dialog-cancel").hasActiveFocus(), "the dialog open")
        cancel = find(app.window, "dialog-cancel")
        assert read(cancel, "palette.button") == QColor(colours["control"]), mode
        assert read(cancel, "palette.buttonText") == QColor(colours["text"]), mode
        press(app.window, Qt.Key.Key_Escape)
        wait_until(restore.hasActiveFocus, "the dialog closed")

    dialog_wears("light")
    app.shell.themeMode = "dark"  # the dialog exists already: it must follow the change
    dialog_wears("dark")
    assert read(find(app.window, "language"), "popup.palette.base") == QColor(colours_of("dark")["surface"])
    app.shell.themeMode = "light"
    dialog_wears("light")


def test_an_accent_colour_chosen_with_the_keyboard(open_app: OpenApp) -> None:
    app = open_app()
    app.shell.page = "appearance"
    own = find(app.window, "accent-own")
    first, last = (find(app.window, f"accent-{colour[1:]}") for colour in (ACCENTS[0], ACCENTS[-1]))
    wait_until(own.isVisible)
    focus(own)
    press(app.window, Qt.Key.Key_Left)  # a radio button is before it: not a colour
    assert own.hasActiveFocus()
    press(app.window, Qt.Key.Key_Right)
    assert first.hasActiveFocus() and app.shell.accentColor == "", "moving the focus chooses nothing"
    press(app.window, Qt.Key.Key_Space)
    wait_until(lambda: app.shell.accentColor == ACCENTS[0], "the accent colour chosen by Space")
    assert first.property("selected") is True

    focus(last)
    press(app.window, Qt.Key.Key_Right)  # the field of the code is after it: not a colour
    assert last.hasActiveFocus()
    press(app.window, Qt.Key.Key_Return)
    wait_until(lambda: app.shell.accentColor == ACCENTS[-1], "the accent colour chosen by Enter")


def test_an_accent_colour_chosen_with_the_mouse(open_app: OpenApp) -> None:
    app = open_app()
    app.shell.page = "appearance"
    own = find(app.window, "accent-own")
    swatch = find(app.window, f"accent-{ACCENTS[4][1:]}")
    wait_until(swatch.isVisible)
    assert own.property("selected") is True and swatch.property("selected") is False
    click(app.window, swatch)
    wait_until(lambda: app.shell.accentColor == ACCENTS[4], "the accent colour")
    assert swatch.property("selected") is True and own.property("selected") is False
    assert app.shell.theme.accent == QColor(colours_of("light", ACCENTS[4])["accent"])
