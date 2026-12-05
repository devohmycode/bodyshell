"""What the terminal and the environment tell the app (docs/tui-shell.md, "Rules for the terminal").

Colour depth, `NO_COLOR`, ASCII symbols, the system's language and whether the terminal's background is dark. Each
function reads the mapping it is given, so that tests can pass their own environment.
"""

from __future__ import annotations

import sys
from collections.abc import Mapping
from dataclasses import dataclass
from typing import TextIO

from . import ASCII_VARIABLE


@dataclass(frozen=True)
class Depth:
    """How many colours the terminal draws, and what told the app."""

    colours: str
    """`truecolor`, `256` or `16`."""

    source: str
    """The variable that decided (`COLORTERM`, `WT_SESSION`, `TERM`, `TEXTUAL_COLOR_SYSTEM`), or empty for the default."""

    @property
    def textual(self) -> str:
        """The same depth as Textual's `TEXTUAL_COLOR_SYSTEM` names it."""
        return {"truecolor": "truecolor", "256": "256", "16": "standard"}[self.colours]


def colour_depth(environ: Mapping[str, str]) -> Depth:
    """Truecolor when `COLORTERM` says so or `WT_SESSION` is set (Windows Terminal, which draws 24-bit colours but
    sets neither `COLORTERM` nor `TERM`), else 256 colours when `TERM` holds `256`, else 16.

    One addition to the rule of docs/tui-shell.md: a `TEXTUAL_COLOR_SYSTEM` set by the user wins.
    """
    forced = environ.get("TEXTUAL_COLOR_SYSTEM", "").strip().lower()
    if forced in ("truecolor", "256", "standard"):
        return Depth("16" if forced == "standard" else forced, "TEXTUAL_COLOR_SYSTEM")
    if environ.get("COLORTERM", "").strip().lower() in ("truecolor", "24bit"):
        return Depth("truecolor", "COLORTERM")
    if environ.get("WT_SESSION", "").strip():
        return Depth("truecolor", "WT_SESSION")
    term = environ.get("TERM", "").strip().lower()
    if "256" in term:
        return Depth("256", "TERM")
    return Depth("16", "TERM" if term else "")


def no_color(environ: Mapping[str, str]) -> bool:
    """`NO_COLOR`, whatever its value, turns every colour off (Textual reads it the same way)."""
    return "NO_COLOR" in environ


def ascii_reason(environ: Mapping[str, str], stream: TextIO | None = None) -> str | None:
    """Why the app must draw with ASCII whatever the setting says: the variable, or a terminal without UTF-8."""
    if environ.get(ASCII_VARIABLE, "").strip().lower() in ("1", "true", "yes", "on"):
        return ASCII_VARIABLE
    out = stream if stream is not None else sys.__stdout__
    try:
        terminal = out is not None and out.isatty()
    except (AttributeError, ValueError):
        terminal = False
    encoding = (getattr(out, "encoding", None) or "").lower().replace("-", "").replace("_", "")
    if terminal and encoding and encoding != "utf8":
        return "encoding"
    return None


def system_language(environ: Mapping[str, str], platform: str = sys.platform) -> str:
    """`fr` when the system speaks French, else `en`: `LC_ALL`, `LC_MESSAGES`, `LANG`, then Windows' own language."""
    for name in ("LC_ALL", "LC_MESSAGES", "LANG"):
        value = environ.get(name, "").strip()
        if value:
            return "fr" if value.lower().startswith("fr") else "en"
    if platform == "win32":
        return "fr" if _windows_language_is_french() else "en"
    return "en"


def _windows_language_is_french() -> bool:
    try:
        import ctypes

        language_id = ctypes.windll.kernel32.GetUserDefaultUILanguage()  # type: ignore[attr-defined]
    except (AttributeError, OSError):
        return False
    return language_id & 0x3FF == 0x0C  # LANG_FRENCH, whatever the country


def background_is_dark(environ: Mapping[str, str]) -> bool:
    """Whether the terminal's background is dark: `COLORFGBG` tells where the terminal sets it, else dark.

    Textual cannot ask the terminal for its background, so "System" relies on this variable (rxvt, Konsole and others
    set it, as `15;0`: white on black).
    """
    last = environ.get("COLORFGBG", "").split(";")[-1].strip()
    if not last.isdigit():
        return True
    return int(last) in (0, 1, 2, 3, 4, 5, 6, 8)
