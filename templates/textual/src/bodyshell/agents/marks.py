"""What the agent components share: their marks in Unicode and ASCII, their colours, lines cut at the right edge, and
numbers written the way the current language writes them."""

from __future__ import annotations

from collections.abc import Sequence

from rich.cells import cell_len
from textual.content import Content
from textual.dom import DOMNode
from textual.widget import Widget

from ..i18n import current_language, t
from ..symbols import symbols_of

STATE_MARKS = {
    "waiting": ("○", "o"),
    "running": ("●", "*"),
    "done": ("✓", "+"),
    "failed": ("✗", "x"),
    "cancelled": ("–", "-"),
}
"""The mark of a task of the plan or of a tool call, in each state: Unicode, then ASCII."""

STATE_STYLES = {
    "waiting": "$text-muted",
    "running": "$accent",
    "done": "$success",
    "failed": "$danger",
    "cancelled": "$text-muted",
}

MARKS = {
    "folded": ("▸", ">"),
    "unfolded": ("▾", "v"),
    "arriving": ("▍", "_"),
    "more": ("↓", "v"),
    "up": ("↑", "Up"),
}
"""Other marks: a block that unfolds, an unfolded one, text still arriving, more below, the ↑ key."""

Part = tuple[str, str]
"""A piece of a line: its text and its style (a TCSS variable such as `$accent`, `bold`, or nothing)."""


def ascii_symbols(node: DOMNode) -> bool:
    return symbols_of(node).name == "ascii"


def mark(node: DOMNode, name: str) -> str:
    unicode, ascii = MARKS[name]
    return ascii if ascii_symbols(node) else unicode


def state_mark(node: DOMNode, state: str) -> Part:
    unicode, ascii = STATE_MARKS[state]
    return (ascii if ascii_symbols(node) else unicode, STATE_STYLES[state])


def cut(parts: Sequence[Part], width: int, ellipsis: str) -> list[Part]:
    """The parts that hold in `width` cells, the last one cut with the ellipsis when they do not all hold."""
    if sum(cell_len(text) for text, _ in parts) <= width:
        return list(parts)
    room = max(0, width - cell_len(ellipsis))
    out: list[Part] = []
    for text, style in parts:
        length = cell_len(text)
        if length <= room:
            out.append((text, style))
            room -= length
            continue
        piece = (Content(text).truncate(room).plain if room else "").rstrip()
        if piece:
            out.append((piece + ellipsis, style))
            break
        # Nothing of this part holds: the ellipsis follows the last words before it, not a gap.
        while out and not out[-1][0].strip():
            out.pop()
        if out:
            last, last_style = out.pop()
            out.append((last.rstrip() + ellipsis, last_style))
        else:
            out.append((ellipsis, style))
        break
    return out


def line(node: Widget, left: Sequence[Part], right: Sequence[Part] = (), width: int | None = None) -> Content:
    """One line of `width` cells (the widget's own by default): `left`, cut with an ellipsis when it does not hold,
    and `right` against the right edge."""
    width = node.size.width if width is None else width
    ellipsis = symbols_of(node).ellipsis
    right_length = sum(cell_len(text) for text, _ in right)
    if right and right_length + 2 > width:
        right, right_length = (), 0
    room = width - (right_length + 2 if right else 0)
    pieces = cut(left, room, ellipsis)
    if right:
        used = sum(cell_len(text) for text, _ in pieces)
        pieces.append((" " * (width - used - right_length), ""))
        pieces.extend(right)
    return Content.assemble(*pieces)


def lines(*rows: Content) -> Content:
    return Content("\n").join(rows)


class Drawn(Widget):
    """A widget drawn as whole lines cut at its width (`rows`): it never wraps, and is as tall as its lines."""

    def rows(self, width: int) -> list[Content]:
        raise NotImplementedError

    def render(self) -> Content:
        return lines(*self.rows(self.size.width))

    def get_content_height(self, container: object, viewport: object, width: int) -> int:
        return len(self.rows(width))


def decimal(value: float, digits: int = 1) -> str:
    text = f"{value:.{digits}f}"
    return text.replace(".", ",") if current_language() == "fr" else text


def duration(seconds: float) -> str:
    """`0.2 s`, `3.4 s` (`0,2 s` in French)."""
    return t("agent.seconds", value=decimal(seconds))


def tokens(count: int) -> str:
    """`950`, `12.4k`, `200k`."""
    if count < 1000:
        return str(count)
    text = decimal(count / 1000)
    return f"{text[:-2] if text.endswith(('.0', ',0')) else text}k"
