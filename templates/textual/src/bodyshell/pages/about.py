"""The About page: name, version, runtime, settings file, licences."""

from __future__ import annotations

import platform
from importlib.metadata import version

from textual.content import Content
from textual.widgets import Static

from .. import APP_NAME, __version__
from ..i18n import t
from .base import Field, Page, text


class AboutPage(Page):
    TITLE_KEY = "page.about"

    def compose(self):
        yield text(t("about.title"), "page-title")
        runtime = f"Python {platform.python_version()}, Textual {version('textual')}, Rich {version('rich')}"
        rows = [
            (t("about.name"), APP_NAME),
            (t("about.version"), __version__),
            (t("about.runtime"), runtime),
            (t("about.settings_file"), self.shell.settings_file_label),
            (t("about.licences"), t("about.licences_text")),
        ]
        for label, value in rows:
            yield Field(label, Static(Content(value), classes="field-value"))
