"""What the environment tells the app: colour depth, NO_COLOR, ASCII, language, background."""

from __future__ import annotations

import io

from bodyshell import ASCII_VARIABLE
from bodyshell.terminal import Depth, ascii_reason, background_is_dark, colour_depth, no_color, system_language


class FakeTerminal(io.StringIO):
    def __init__(self, encoding: str, tty: bool = True) -> None:
        super().__init__()
        self._encoding = encoding
        self._tty = tty

    @property
    def encoding(self) -> str:  # type: ignore[override]
        return self._encoding

    def isatty(self) -> bool:
        return self._tty


def test_colour_depth_follows_colorterm_then_term() -> None:
    assert colour_depth({"COLORTERM": "truecolor", "TERM": "xterm"}) == Depth("truecolor", "COLORTERM")
    assert colour_depth({"COLORTERM": "24bit"}).colours == "truecolor"
    assert colour_depth({"TERM": "xterm-256color"}) == Depth("256", "TERM")
    assert colour_depth({"TERM": "screen-256"}).colours == "256"
    assert colour_depth({"TERM": "xterm"}) == Depth("16", "TERM")
    assert colour_depth({}) == Depth("16", "")


def test_colour_depth_in_windows_terminal_and_when_forced() -> None:
    assert colour_depth({"WT_SESSION": "5a1b", "TERM": "xterm-256color"}) == Depth("truecolor", "WT_SESSION")
    assert colour_depth({"COLORTERM": "truecolor", "WT_SESSION": "5a1b"}).source == "COLORTERM"
    assert colour_depth({"WT_SESSION": ""}) == Depth("16", "")
    assert colour_depth({"TEXTUAL_COLOR_SYSTEM": "standard", "COLORTERM": "truecolor"}) == Depth("16", "TEXTUAL_COLOR_SYSTEM")


def test_each_depth_has_its_textual_name() -> None:
    assert [Depth(c, "").textual for c in ("truecolor", "256", "16")] == ["truecolor", "256", "standard"]


def test_no_color_whatever_its_value() -> None:
    assert no_color({"NO_COLOR": ""})
    assert no_color({"NO_COLOR": "1"})
    assert not no_color({})


def test_ascii_from_the_variable_or_a_terminal_without_utf8() -> None:
    utf8 = FakeTerminal("utf-8")
    assert ascii_reason({ASCII_VARIABLE: "1"}, utf8) == ASCII_VARIABLE
    assert ascii_reason({ASCII_VARIABLE: "0"}, utf8) is None
    assert ascii_reason({}, utf8) is None
    assert ascii_reason({}, FakeTerminal("cp1252")) == "encoding"
    assert ascii_reason({}, FakeTerminal("UTF8")) is None
    # Output that goes to a file or a pipe is no terminal: its encoding says nothing.
    assert ascii_reason({}, FakeTerminal("cp1252", tty=False)) is None


def test_the_system_language_is_french_or_english() -> None:
    assert system_language({"LC_ALL": "fr_FR.UTF-8", "LANG": "en_US.UTF-8"}, "linux") == "fr"
    assert system_language({"LC_MESSAGES": "fr_CA", "LANG": "en_US"}, "linux") == "fr"
    assert system_language({"LANG": "de_DE.UTF-8"}, "linux") == "en"
    assert system_language({"LANG": "C"}, "linux") == "en"
    assert system_language({}, "linux") == "en"


def test_the_background_from_colorfgbg_else_dark() -> None:
    assert background_is_dark({"COLORFGBG": "15;0"})
    assert not background_is_dark({"COLORFGBG": "0;15"})
    assert not background_is_dark({"COLORFGBG": "0;default;7"})
    assert background_is_dark({"COLORFGBG": "default"})
    assert background_is_dark({})
