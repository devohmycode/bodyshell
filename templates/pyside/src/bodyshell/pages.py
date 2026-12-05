"""The pages of the app, in the order the navigation pane shows them.

To add one: write its QML in `qml/pages/`, give it an icon in `qml/icons/`, its name in both catalogues
(`[page]` in `locales/en.toml` and `fr.toml`), and its line below.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Page:
    key: str
    """Names the page: `shell.page = "home"` opens it."""
    title: str
    """The catalogue key of its name."""
    icon: str
    """Its icon, a file of `qml/icons/`."""
    source: str
    """Its QML, a file of `qml/pages/`."""


PAGES = (
    Page("home", "page.home", "home.svg", "HomePage.qml"),
    Page("appearance", "page.appearance", "appearance.svg", "AppearancePage.qml"),
    # @bodyshell:if gallery
    Page("components", "page.components", "components.svg", "ComponentsPage.qml"),
    # @bodyshell:end
    Page("about", "page.about", "about.svg", "AboutPage.qml"),
)
