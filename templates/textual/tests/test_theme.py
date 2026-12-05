"""The palette of docs/tui-shell.md, its themes and fallbacks: 256 colours, 16 colours, NO_COLOR, ASCII symbols."""

from __future__ import annotations

from pathlib import Path

import pytest
from conftest import screen_lines, strips
from rich.color import ColorType
from rich.segment import Segment
from rich.style import Style as RichStyle
from textual.color import Color

from bodyshell import ASCII_VARIABLE
from bodyshell.app import ShellApp
from bodyshell.pages import PAGES
from bodyshell.settings import Settings, save
from bodyshell.terminal import Depth
from bodyshell.theme import NAMES, Xterm256, palette

DOC = {  # docs/tui-shell.md, "Palette": light, its xterm number, dark, its xterm number
    "background": ("#f4f5f7", 255, "#1c1f25", 234),
    "surface": ("#ffffff", 231, "#252930", 235),
    "text": ("#1f2329", 235, "#d5d7db", 188),
    "text-muted": ("#5b636e", 241, "#9aa1ab", 247),
    "accent": ("#2f6a85", 24, "#79b4cf", 110),
    "success": ("#1d7350", 23, "#5fc49a", 78),
    "warning": ("#8a5a00", 94, "#e2b552", 179),
    "danger": ("#b02e26", 124, "#ee8077", 210),
    "border": ("#c9cdd4", 252, "#3b4049", 238),
}
SIXTEEN = {
    "background": "ansi_default",
    "surface": "ansi_default",
    "text": "ansi_default",
    "text-muted": "ansi_bright_black",
    "accent": "ansi_cyan",
    "success": "ansi_green",
    "warning": "ansi_yellow",
    "danger": "ansi_red",
    "border": "ansi_bright_black",
}
PAIRS = [  # a text and what it stands on, all above 4.5:1 in both themes
    ("text", "background"),
    ("text", "surface"),
    ("text-muted", "background"),
    ("text-muted", "surface"),
    ("accent", "background"),
    ("accent", "surface"),
    ("success", "background"),
    ("warning", "background"),
    ("danger", "background"),
    ("background", "accent"),
]


def contrast(a: str, b: str) -> float:
    def luminance(hex_colour: str) -> float:
        channels = [int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
        r, g, b = (c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels)
        return 0.2126 * r + 0.7152 * g + 0.0722 * b

    high, low = sorted((luminance(a), luminance(b)), reverse=True)
    return (high + 0.05) / (low + 0.05)


def test_the_palette_is_the_one_of_the_shell_document() -> None:
    assert tuple(palette("light")["colors"]) == NAMES
    for name, (light, light_256, dark, dark_256) in DOC.items():
        assert palette("light")["colors"][name] == light
        assert palette("light")["xterm256"][name] == light_256
        assert palette("dark")["colors"][name] == dark
        assert palette("dark")["xterm256"][name] == dark_256
        assert palette("light")["ansi16"][name] == palette("dark")["ansi16"][name] == SIXTEEN[name]


@pytest.mark.parametrize("mode", ["light", "dark"])
def test_every_text_stays_readable(mode: str) -> None:
    colours = palette(mode)["colors"]
    for text, on in PAIRS:
        assert contrast(colours[text], colours[on]) >= 4.5, (text, on, mode)


async def test_dark_by_default_and_the_theme_follows_the_setting(environment: Path) -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        assert app.theme == "shell-dark"
        assert app.screen.styles.background == Color.parse(DOC["background"][2])
        await pilot.press(str([p for p, _ in PAGES].index("appearance") + 1), "tab", "right", "right")
        assert app.theme == "shell-light"
        await pilot.pause()
        assert app.screen.styles.background == Color.parse(DOC["background"][0])
        assert "light · English" in screen_lines(app)[0]


async def test_system_follows_the_terminal_background(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("COLORFGBG", "0;15")
    app = ShellApp()
    async with app.run_test():
        assert app.theme == "shell-light"


async def test_the_focused_list_shows_its_row_as_background_on_accent() -> None:
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.pause()
        row = strips(app)[3]
        style = next(s for text, s, _ in row if "Home" in text and s is not None)
        assert style.bgcolor is not None and style.bgcolor.triplet is not None
        assert "#{:02x}{:02x}{:02x}".format(*style.bgcolor.triplet) == DOC["accent"][2]
        assert "#{:02x}{:02x}{:02x}".format(*style.color.triplet) == DOC["background"][2]  # type: ignore[union-attr]
        assert style.bold


def test_the_256_colour_filter_gives_each_colour_its_xterm_number() -> None:
    accent = Color.parse(DOC["accent"][2]).rich_color
    other = Color.parse("#123456").rich_color
    segments = [Segment("a", RichStyle(color=accent, bgcolor=Color.parse(DOC["background"][0]).rich_color)), Segment("b", RichStyle(color=other))]
    out = Xterm256().apply(segments, Color(0, 0, 0))
    assert out[0].style is not None and out[0].style.color is not None and out[0].style.bgcolor is not None
    assert (out[0].style.color.type, out[0].style.color.number) == (ColorType.EIGHT_BIT, DOC["accent"][3])
    assert out[0].style.bgcolor.number == DOC["background"][1]
    assert out[1].style == RichStyle(color=other)  # not a palette colour: left to the terminal's rounding


async def test_a_256_colour_terminal_draws_the_palette_numbers() -> None:
    app = ShellApp(depth=Depth("256", "TERM"))
    async with app.run_test() as pilot:
        await pilot.pause()
        assert any(isinstance(f, Xterm256) for f in app.get_line_filters())
        # Textual applies the line filters as it draws each widget.
        style = next(s for text, s, _ in strips(app)[3] if "Home" in text and s is not None)
        assert style.bgcolor is not None and style.bgcolor.type == ColorType.EIGHT_BIT
        assert style.bgcolor.number == DOC["accent"][3]
    truecolor = ShellApp(depth=Depth("truecolor", "COLORTERM"))
    assert not any(isinstance(f, Xterm256) for f in truecolor.get_line_filters())


async def test_16_colours_keep_the_terminal_colours_and_reverse_the_selected_row() -> None:
    app = ShellApp(depth=Depth("16", "TERM"))
    async with app.run_test() as pilot:
        await pilot.pause()
        assert app.theme == "shell-ansi-dark"
        assert app.ansi and app.native_ansi_color
        style = next(s for text, s, _ in strips(app)[3] if "Home" in text and s is not None)
        assert style.reverse and style.bold
        assert style.color is not None and style.color.is_default
        body = next(s for text, s, _ in strips(app)[3] if "Welcome" in text and s is not None)
        assert body.color is not None and body.color.is_default and not body.reverse


async def test_no_color_turns_every_colour_off_and_keeps_the_emphasis(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("NO_COLOR", "1")
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(str([p for p, _ in PAGES].index("appearance") + 1))
        await pilot.pause()
        assert app.no_color and app.ansi
        assert "no colour (NO_COLOR)" in "\n".join(screen_lines(app))
        lines = strips(app)
        for line in lines:
            for _, style, _ in line:
                if style is not None:
                    assert style.color is None or style.color.is_default
                    assert style.bgcolor is None or style.bgcolor.is_default
        row = 3 + [p for p, _ in PAGES].index("appearance")  # the pages start on the fourth line
        highlighted = next(s for text, s, _ in lines[row] if "Appearance" in text and s is not None)
        assert highlighted.reverse


async def test_ascii_symbols_from_the_setting(environment: Path) -> None:
    save(Settings(symbols="ascii"), environment / "settings.toml")
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.pause()
        lines = screen_lines(app)
        assert " > " in lines[0] and "dark - English" in lines[0]
        assert lines[1].startswith("+- Pages ") and lines[2].startswith("|")
        assert lines[3][1:9] == " > Home "
        assert lines[23].startswith(" Up/Down move")
        assert all(ord(c) < 128 for line in lines for c in line)


async def test_ascii_symbols_forced_by_the_variable(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(ASCII_VARIABLE, "1")
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(str([p for p, _ in PAGES].index("appearance") + 1))
        await pilot.pause()
        assert app.symbols.name == "ascii"
        hints = [str(hint.render()) for hint in app.query(".hint")]
        assert any(hint.endswith(f"ASCII is forced by {ASCII_VARIABLE}.") for hint in hints)


async def test_switching_to_ascii_on_the_appearance_page_redraws_at_once(environment: Path) -> None:
    app = ShellApp()
    async with app.run_test(size=(80, 24)) as pilot:
        await pilot.press(str([p for p, _ in PAGES].index("appearance") + 1))
        app.query_one("#symbols").focus()
        await pilot.press("right")
        await pilot.pause()
        assert screen_lines(app)[1].startswith("+- Pages ")
        assert app.focused is not None and app.focused.id == "symbols"
        assert "(*) ASCII" in "\n".join(screen_lines(app))
    assert 'symbols = "ascii"' in (environment / "settings.toml").read_text(encoding="utf-8")
