"""The theme: the palette's colours, light or dark, and the accent colour.

`palette/light.json` and `palette/dark.json` hold the colours of each mode, under the same names (`docs/tokens.md`
lists them). `Theme` gives them to the QML as properties (`theme.background`, `theme.textMuted`, `theme.accent`), and
`Main.qml` dresses Qt Quick's controls with them through its `palette`. The mode follows the setting, or the system
for "system"; a chosen accent colour replaces the palette's own, darkened or lightened until it reads.
"""

from __future__ import annotations

import colorsys
import json
import sys
from collections.abc import Iterable
from functools import cache
from importlib.resources import files

from PySide6.QtCore import Property, QObject, Qt, Signal
from PySide6.QtGui import QColor, QGuiApplication

MODES = ("system", "light", "dark")

ACCENTS = ("#2563a8", "#1f7a72", "#2e7d46", "#a15c00", "#b3372f", "#a83271", "#6b4fbb", "#55606e")
"""The accent colours the Appearance page suggests, after the palette's own."""

READABLE = 4.5
"""The contrast a chosen accent keeps with what it is drawn on, and its text with it (WCAG AA)."""

ON_ACCENT = ("#ffffff", "#111417")
"""The two texts an accent can carry: the one that reads better on it is used."""

GROUNDS = ("background", "surface", "pane")
"""The colours the accent is drawn on: links, the mark of the current page, focus rings."""


@cache
def palette(mode: str) -> dict[str, str]:
    """The colours of a mode (`light` or `dark`) as its file writes them, by name."""
    text = files(__package__).joinpath("palette", f"{mode}.json").read_text(encoding="utf-8")
    return dict(json.loads(text)["colors"])


def _rgb(colour: str) -> tuple[float, float, float]:
    value = colour.lstrip("#")
    return (int(value[0:2], 16) / 255, int(value[2:4], 16) / 255, int(value[4:6], 16) / 255)


def _hex(red: float, green: float, blue: float) -> str:
    return "#" + "".join(f"{round(min(1.0, max(0.0, part)) * 255):02x}" for part in (red, green, blue))


def luminance(colour: str) -> float:
    """The relative luminance of a colour (WCAG), from 0 for black to 1 for white."""
    red, green, blue = (part / 12.92 if part <= 0.04045 else ((part + 0.055) / 1.055) ** 2.4 for part in _rgb(colour))
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue


def contrast(first: str, second: str) -> float:
    """The WCAG contrast of two colours, from 1 to 21."""
    lighter, darker = sorted((luminance(first), luminance(second)), reverse=True)
    return (lighter + 0.05) / (darker + 0.05)


def mix(colour: str, other: str, share: float) -> str:
    """A colour with a share of another in it: 0 gives the first, 1 the second."""
    return _hex(*(a + (b - a) * share for a, b in zip(_rgb(colour), _rgb(other), strict=True)))


def readable(colour: str, grounds: Iterable[str], minimum: float = READABLE) -> str:
    """A colour darkened (on light grounds) or lightened (on dark ones) until it reads on each of them."""
    grounds = tuple(grounds)
    step = 0.01 if max(luminance(ground) for ground in grounds) < 0.5 else -0.01
    hue, lightness, saturation = colorsys.rgb_to_hls(*_rgb(colour))
    result = colour
    while min(contrast(result, ground) for ground in grounds) < minimum and 0.0 < lightness < 1.0:
        lightness = min(1.0, max(0.0, lightness + step))
        result = _hex(*colorsys.hls_to_rgb(hue, lightness, saturation))
    return result


def text_on(colour: str) -> str:
    """White or near-black: the text that reads better on a colour."""
    return max(ON_ACCENT, key=lambda text: contrast(text, colour))


def colours_of(mode: str, accent: str = "") -> dict[str, str]:
    """The colours of a mode with the chosen accent in them, and the ones worked out from the others."""
    colours = dict(palette(mode))
    if accent:
        colours["accent"] = readable(accent, (colours[ground] for ground in GROUNDS))
        colours["accent-text"] = text_on(colours["accent"])
    # Text of a control that is switched off: no contrast is asked of it.
    colours["text-disabled"] = mix(colours["text-muted"], colours["background"], 0.45)
    # Scroll bar handles and the outline of pop-ups: between the border and the muted text.
    colours["shade"] = mix(colours["border"], colours["text-muted"], 0.5)
    # Text on the danger colour (a destructive button): white or near-black, whichever reads better.
    colours["danger-text"] = text_on(colours["danger"])
    return colours


def system_is_dark() -> bool:
    """Whether the system asks for dark colours (False where it does not say)."""
    return QGuiApplication.styleHints().colorScheme() == Qt.ColorScheme.Dark


def system_reduces_motion() -> bool:
    """Whether the system asks for less motion: Windows' "Animation effects" switched off (False elsewhere)."""
    if sys.platform != "win32":
        return False
    import ctypes

    spi_getclientareaanimation = 0x1042
    animated = ctypes.c_int(1)
    if not ctypes.windll.user32.SystemParametersInfoW(spi_getclientareaanimation, 0, ctypes.byref(animated), 0):
        return False
    return not animated.value


def _colour(name: str, changed: Signal) -> Property:
    """A property of `Theme` that gives one colour to the QML and follows the theme's changes."""

    def read(theme: Theme) -> QColor:
        return QColor(theme.colours[name])

    return Property(QColor, read, notify=changed)


class Theme(QObject):
    """The colours on screen, as `theme` in the QML; `changed` tells every binding at once."""

    changed = Signal()

    def __init__(self, mode: str = "system", accent: str = "", parent: QObject | None = None) -> None:
        super().__init__(parent)
        self._mode = mode
        self._accent = accent
        self._dark = False
        self._reduced_motion = system_reduces_motion()
        self.colours: dict[str, str] = {}
        QGuiApplication.styleHints().colorSchemeChanged.connect(self._refresh)
        self.apply(mode, accent)

    def apply(self, mode: str, accent: str) -> None:
        """Takes the mode (`system`, `light`, `dark`) and the accent (`#rrggbb`, or "" for the palette's own)."""
        self._mode = mode
        self._accent = accent
        # Qt follows too: the system's title bar and Qt's own dialogs turn dark or light with the app.
        scheme = {"light": Qt.ColorScheme.Light, "dark": Qt.ColorScheme.Dark}.get(mode, Qt.ColorScheme.Unknown)
        QGuiApplication.styleHints().setColorScheme(scheme)
        self._refresh()

    def _refresh(self, *_: object) -> None:
        dark = self._mode == "dark" or (self._mode == "system" and system_is_dark())
        colours = colours_of("dark" if dark else "light", self._accent)
        if dark != self._dark or colours != self.colours:
            self._dark = dark
            self.colours = colours
            self.changed.emit()

    @Property(bool, notify=changed)
    def dark(self) -> bool:
        return self._dark

    @Property(bool, constant=True)
    def reducedMotion(self) -> bool:
        """Whether the system asked for less motion when the app started: a spinner then barely moves."""
        return self._reduced_motion

    @Property(QColor, notify=changed)
    def ownAccent(self) -> QColor:
        """The palette's own accent in the current mode, whatever accent is chosen."""
        return QColor(palette("dark" if self._dark else "light")["accent"])

    background = _colour("background", changed)
    surface = _colour("surface", changed)
    pane = _colour("pane", changed)
    control = _colour("control", changed)
    text = _colour("text", changed)
    textMuted = _colour("text-muted", changed)
    textDisabled = _colour("text-disabled", changed)
    accent = _colour("accent", changed)
    accentText = _colour("accent-text", changed)
    success = _colour("success", changed)
    warning = _colour("warning", changed)
    danger = _colour("danger", changed)
    dangerText = _colour("danger-text", changed)
    border = _colour("border", changed)
    shade = _colour("shade", changed)
