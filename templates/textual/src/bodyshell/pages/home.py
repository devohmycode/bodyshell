"""The Home page: a welcome, two cards about what the template holds, the first steps."""

from __future__ import annotations

from textual.containers import Grid
from textual.content import Content
from textual.widgets import Static

from .. import APP_NAME
from ..i18n import t
from .base import Page, text


class Card(Static):
    """A short text in a box, its title on the top border."""

    def __init__(self, title: str, body: str) -> None:
        super().__init__(Content(body), classes="card")
        self.border_title = title


class HomePage(Page):
    TITLE_KEY = "page.home"

    def compose(self):
        yield text(t("home.title", app=APP_NAME), "page-title")
        yield text(t("home.intro"), "paragraph")
        with Grid(classes="cards"):
            yield Card(t("home.card_shell_title"), t("home.card_shell_body"))
            yield Card(t("home.card_theme_title"), t("home.card_theme_body"))
        yield text(t("home.start_title"), "section-title")
        yield text(f"1. {t('home.step_rename')}", "step")
        yield text(f"2. {t('home.step_pages')}", "step")
