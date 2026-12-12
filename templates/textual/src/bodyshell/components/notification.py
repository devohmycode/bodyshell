"""The notification that goes away by itself."""

from __future__ import annotations

from textual.dom import DOMNode
from textual.notifications import SeverityLevel

TOAST_SECONDS = 4.0
"""How long a notification stays on screen."""


def toast(node: DOMNode, message: str, *, title: str = "", severity: SeverityLevel = "information", seconds: float | None = None) -> None:
    """Shows a notification in the corner of the screen, which goes away by itself after `seconds`."""
    node.app.notify(message, title=title, severity=severity, timeout=TOAST_SECONDS if seconds is None else seconds, markup=False)
