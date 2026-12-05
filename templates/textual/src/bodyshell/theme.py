"""The palette of docs/tui-shell.md as Textual themes, with its 256- and 16-colour fallbacks.

`palette/light.json` and `palette/dark.json` hold the nine colours (`colors`), the xterm colour each one falls back
to in a 256-colour terminal (`xterm256`) and the terminal colour it becomes in 16 colours (`ansi16`).

- Truecolor: the themes `shell-light` and `shell-dark`, built from `colors`.
- 256 colours: the same themes, and `Xterm256`, a line filter that gives each of the nine colours its own xterm number
  (Rich would pick the nearest one, which is not always the palette's).
- 16 colours, or `NO_COLOR`: `shell-ansi-light` and `shell-ansi-dark`, built from `ansi16`, which keep the terminal's
  own background and text and show the selected row in reverse video. With `NO_COLOR`, Textual then removes every
  colour and the emphasis stays: bold, underline, reverse.

In TCSS the nine colours are `$background`, `$surface`, `$text`, `$text-muted`, `$accent`, `$success`, `$warning`,
`$danger` (also `$error`) and `$border-blurred` (Textual's `$border` is the border of the focused widget, the accent).
"""

from __future__ import annotations

import json
from functools import cache
from importlib.resources import files
from typing import Any

from rich.color import Color as RichColor
from rich.color import ColorType
from rich.segment import Segment
from rich.style import Style as RichStyle
from textual.color import Color
from textual.filter import LineFilter
from textual.theme import Theme

NAMES = ("background", "surface", "text", "text-muted", "accent", "success", "warning", "danger", "border")
MODES = ("light", "dark")
SELECTION = "ansi_cyan"
"""In 16 colours, the background that marks a selection (the accent), turned into reverse video."""


@cache
def palette(mode: str) -> dict[str, Any]:
    """The palette file of a mode, as it is written."""
    text = files(__package__).joinpath("palette", f"{mode}.json").read_text(encoding="utf-8")
    return json.loads(text)


def theme_name(mode: str, ansi: bool) -> str:
    return f"shell-ansi-{mode}" if ansi else f"shell-{mode}"


def _theme(name: str, mode: str, c: dict[str, str], variables: dict[str, str], ansi: bool) -> Theme:
    return Theme(
        name=name,
        primary=c["accent"],
        secondary=c["accent"],
        accent=c["accent"],
        foreground=c["text"],
        background=c["background"],
        surface=c["surface"],
        panel=c["surface"],
        boost=c["surface"] if ansi else None,
        success=c["success"],
        warning=c["warning"],
        error=c["danger"],
        dark=mode == "dark",
        ansi=ansi,
        variables={
            "text": c["text"],
            "text-muted": c["text-muted"],
            "danger": c["danger"],
            "border": c["accent"],
            "border-blurred": c["border"],
            "scrollbar": c["border"],
            "scrollbar-hover": c["text-muted"],
            "scrollbar-active": c["accent"],
            "scrollbar-background": c["background"],
            "scrollbar-background-hover": c["background"],
            "scrollbar-background-active": c["background"],
            "scrollbar-corner-color": c["background"],
            **variables,
        },
    )


def textual_theme(mode: str) -> Theme:
    """The truecolor theme of a mode (also used in 256 colours, through `Xterm256`)."""
    c = palette(mode)["colors"]
    return _theme(
        theme_name(mode, ansi=False),
        mode,
        c,
        {
            # The selected row of the focused list: background on accent; of an inactive list: on surface.
            "block-cursor-foreground": c["background"],
            "block-cursor-background": c["accent"],
            "block-cursor-text-style": "bold",
            "block-cursor-blurred-foreground": c["text"],
            "block-cursor-blurred-background": c["surface"],
            "block-cursor-blurred-text-style": "none",
            "block-hover-background": c["surface"],
            "input-cursor-background": c["text"],
            "input-cursor-foreground": c["background"],
        },
        ansi=False,
    )


def ansi_theme(mode: str) -> Theme:
    """The 16-colour theme of a mode: the terminal's own background and text, reverse video for the selected row."""
    c = palette(mode)["ansi16"]
    return _theme(
        theme_name(mode, ansi=True),
        mode,
        c,
        {
            # The accent as a background marks a selection: `ReverseSelection` draws it in reverse video.
            "block-cursor-foreground": "ansi_default",
            "block-cursor-background": SELECTION,
            "block-cursor-text-style": "bold",
            "block-cursor-blurred-foreground": "ansi_default",
            "block-cursor-blurred-background": "ansi_default",
            "block-cursor-blurred-text-style": "underline",
            "block-hover-background": "ansi_default",
            "input-cursor-background": SELECTION,
            "input-cursor-foreground": "ansi_default",
            "input-cursor-text-style": "none",
            "input-selection-background": SELECTION,
            "input-selection-foreground": "ansi_default",
            "ansi-background": "ansi_default",
            "ansi-foreground": "ansi_default",
        },
        ansi=True,
    )


def all_themes() -> list[Theme]:
    return [make(mode) for make in (textual_theme, ansi_theme) for mode in MODES]


def xterm_numbers() -> dict[tuple[int, int, int], int]:
    """Each colour of both palettes, by its red, green and blue, and its xterm number."""
    numbers: dict[tuple[int, int, int], int] = {}
    for mode in MODES:
        p = palette(mode)
        for name in NAMES:
            numbers[Color.parse(p["colors"][name]).rgb] = int(p["xterm256"][name])
    return numbers


class Xterm256(LineFilter):
    """In a 256-colour terminal, draws each palette colour with the xterm number of docs/tui-shell.md."""

    def __init__(self, numbers: dict[tuple[int, int, int], int] | None = None, enabled: bool = True) -> None:
        super().__init__(enabled=enabled)
        self._colours = {rgb: RichColor.from_ansi(n) for rgb, n in (numbers or xterm_numbers()).items()}
        self._styles: dict[RichStyle, RichStyle] = {}

    def _swap(self, colour: RichColor | None) -> RichColor | None:
        if colour is None or colour.type != ColorType.TRUECOLOR or colour.triplet is None:
            return None
        return self._colours.get(tuple(colour.triplet))

    def _style(self, style: RichStyle) -> RichStyle:
        done = self._styles.get(style)
        if done is None:
            foreground = self._swap(style.color)
            background = self._swap(style.bgcolor)
            done = style if foreground is None and background is None else style + RichStyle(color=foreground, bgcolor=background)
            self._styles[style] = done
        return done

    def apply(self, segments: list[Segment], background: Color) -> list[Segment]:
        return [Segment(text, None if style is None else self._style(style), control) for text, style, control in segments]


class ReverseSelection(LineFilter):
    """In 16 colours and with `NO_COLOR`, draws a selection (text on the accent) in reverse video on the terminal's
    own colours, so that it shows whatever they are, and stays once `NO_COLOR` removes the colours.

    Textual 8.2 turns `text-style: reverse` into swapped colours, which shows nothing when both are the terminal's
    own: hence this filter, which runs before `NO_COLOR`'s.
    """

    REVERSE = RichStyle(color=RichColor.default(), bgcolor=RichColor.default(), reverse=True)

    def __init__(self, enabled: bool = True) -> None:
        super().__init__(enabled=enabled)
        self._marker = Color.parse(SELECTION).rich_color
        self._styles: dict[RichStyle, RichStyle] = {}

    def _style(self, style: RichStyle) -> RichStyle:
        done = self._styles.get(style)
        if done is None:
            done = style + self.REVERSE if style.bgcolor == self._marker else style
            self._styles[style] = done
        return done

    def apply(self, segments: list[Segment], background: Color) -> list[Segment]:
        return [Segment(text, None if style is None else self._style(style), control) for text, style, control in segments]
