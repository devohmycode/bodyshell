"""Panes behind a row of tabs."""

from __future__ import annotations

from typing import ClassVar

from textual.widgets import TabbedContent, TabPane

from .hints import Hints

__all__ = ["TabPane", "TabView"]


class TabView(TabbedContent):
    """Panes behind a row of tabs. With the focus on the tabs, ← → open the previous or next one; Tab goes into the
    pane. Add `TabPane(title, ...)` children, as with Textual's `TabbedContent`."""

    HINTS: ClassVar[Hints] = (("leftright", "hint.switch"),)
