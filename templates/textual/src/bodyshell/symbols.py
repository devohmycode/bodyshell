"""The characters the app draws with, in Unicode and in ASCII (docs/tui-shell.md, "Symbols").

Borders are TCSS (`border: solid`, or `border: ascii` when the app carries the `-ascii` class); everything else drawn
as text takes its characters from here, through `symbols_of(widget)`.
"""

from __future__ import annotations

from dataclasses import dataclass

from textual.dom import DOMNode
from textual.scrollbar import ScrollBarRender


@dataclass(frozen=True)
class Symbols:
    name: str
    pointer: str
    """Marks the current page in the pane."""
    check_on: str
    check_off: str
    radio_on: str
    radio_off: str
    ellipsis: str
    arrow_down: str
    """Says that a value opens a list."""
    crumb: str
    """Between the app's name and the page in the header."""
    dot: str
    """Between the items of the header's state."""
    up_down: str
    left_right: str
    times: str
    """Between the two numbers of a size."""
    bar_full: str
    bar_empty: str
    bar_left: str
    bar_right: str
    spinner: str
    """The frames of the spinner, one character each."""
    rule: str
    """Dialog and gallery separators that are not borders."""


UNICODE = Symbols(
    name="unicode",
    pointer="▸",
    check_on="[✓]",
    check_off="[ ]",
    radio_on="(•)",
    radio_off="( )",
    ellipsis="…",
    arrow_down="▾",
    crumb="›",
    dot="·",
    up_down="↑↓",
    left_right="←→",
    times="×",
    bar_full="█",
    bar_empty="░",
    bar_left="",
    bar_right="",
    spinner="⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏",
    rule="─",
)

ASCII = Symbols(
    name="ascii",
    pointer=">",
    check_on="[x]",
    check_off="[ ]",
    radio_on="(*)",
    radio_off="( )",
    ellipsis="...",
    arrow_down="v",
    crumb=">",
    dot="-",
    up_down="Up/Down",
    left_right="Left/Right",
    times="x",
    bar_full="#",
    bar_empty="-",
    bar_left="[",
    bar_right="]",
    spinner="|/-\\",
    rule="-",
)


def symbols_of(node: DOMNode) -> Symbols:
    """The symbols of the app a widget belongs to (Unicode outside the shell, for instance in a test harness)."""
    try:
        app = node.app
    except Exception:  # not attached to an app yet
        return UNICODE
    return getattr(app, "symbols", UNICODE)


_SCROLLBAR_BARS = (list(ScrollBarRender.VERTICAL_BARS), list(ScrollBarRender.HORIZONTAL_BARS))


def use_scrollbar_symbols(symbols: Symbols) -> None:
    """Textual draws the ends of a scrollbar's thumb with block characters (`▁▂▃`); in ASCII, with spaces on the
    thumb's colour instead. Textual keeps them for the whole process, so the app sets them with its symbols."""
    vertical, horizontal = _SCROLLBAR_BARS
    if symbols.name == "ascii":
        vertical, horizontal = [" "] * len(vertical), [" "] * len(horizontal)
    ScrollBarRender.VERTICAL_BARS = list(vertical)
    ScrollBarRender.HORIZONTAL_BARS = list(horizontal)
