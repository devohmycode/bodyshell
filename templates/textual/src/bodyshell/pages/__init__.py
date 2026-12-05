"""The pages of the navigation pane, in their order: the number keys 1 to 9 open them by their place here."""

from __future__ import annotations

from .about import AboutPage
# @bodyshell:if agents
from .agent import AgentPage
# @bodyshell:end
from .appearance import AppearancePage
from .base import Page
# @bodyshell:if gallery
from .components import ComponentsPage
# @bodyshell:end
from .home import HomePage

PAGES: list[tuple[str, type[Page]]] = [
    ("home", HomePage),
    # @bodyshell:if agents
    ("agent", AgentPage),
    # @bodyshell:end
    # @bodyshell:if gallery
    ("components", ComponentsPage),
    # @bodyshell:end
    ("appearance", AppearancePage),
    ("about", AboutPage),
]
"""Each page's id and class; its name in the pane is the text of its `TITLE_KEY`."""

__all__ = ["PAGES", "Page"]
