"""Tabs, and the notification that goes away by itself."""

from __future__ import annotations

from typing import ClassVar

from textual.dom import DOMNode
from textual.notifications import SeverityLevel
from textual.widgets import TabbedContent, TabPane

from .fields import Hints

__all__ = ["TabPane", "TabView", "toast"]


class TabView(TabbedContent):
    """Panes behind a row of tabs. With the focus on the tabs, ← → open the previous or next one; Tab goes into the
    pane. Add `TabPane(title, ...)` children, as with Textual's `TabbedContent`."""

    HINTS: ClassVar[Hints] = (("leftright", "hint.switch"),)


TOAST_SECONDS = 4.0
"""How long a notification stays on screen."""


def toast(node: DOMNode, message: str, *, title: str = "", severity: SeverityLevel = "information", seconds: float | None = None) -> None:
    """Shows a notification in the corner of the screen, which goes away by itself after `seconds`."""
    node.app.notify(message, title=title, severity=severity, timeout=TOAST_SECONDS if seconds is None else seconds, markup=False)
