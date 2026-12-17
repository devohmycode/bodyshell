"""What the QML reads and changes, as `shell`: the app's name, its pages and the user's settings.

A setting changed from the QML (`shell.themeMode = "dark"`) is applied at once (the theme, the texts) and written
to `settings.toml`. `shell.theme` is `theme` in the QML, `shell.texts` is `tr`.
"""

from __future__ import annotations

import platform
from dataclasses import replace
from pathlib import Path

import PySide6
from PySide6.QtCore import Property, QObject, QUrl, Signal, Slot, qVersion

from . import APP_NAME, CONFIG_DIR_VARIABLE, __version__
from .i18n import LANGUAGE_NAMES, LANGUAGES, resolve, text_map, texts
from .pages import PAGES
from .settings import LANGUAGES as LANGUAGE_SETTINGS
from .settings import THEMES, Settings, colour_or_empty, load, save, settings_path
from .theme import ACCENTS, Theme
from .ui import QML_DIR


def url(*parts: str) -> str:
    """The address of a file of `qml/`, as the QML takes it."""
    return QUrl.fromLocalFile(str(QML_DIR.joinpath(*parts))).toString()


class Shell(QObject):
    pageChanged = Signal()
    settingsChanged = Signal()
    languageChanged = Signal()
    saveErrorChanged = Signal()

    def __init__(self, path: Path | None = None, parent: QObject | None = None) -> None:
        super().__init__(parent)
        self._path = path or settings_path()
        self._settings = load(self._path)
        self._page = PAGES[0].key
        self._language = ""
        self._save_error = ""
        self.theme = Theme(self._settings.theme, self._settings.accent_color, self)
        self.texts = text_map(parent=self)
        self._apply_language()

    # ------------------------------------------------------------------ the app

    @Property(str, constant=True)
    def name(self) -> str:
        return APP_NAME

    @Property(str, constant=True)
    def version(self) -> str:
        return __version__

    @Property(str, constant=True)
    def qtVersion(self) -> str:
        return qVersion()

    @Property(str, constant=True)
    def pysideVersion(self) -> str:
        return PySide6.__version__

    @Property(str, constant=True)
    def pythonVersion(self) -> str:
        return platform.python_version()

    # ------------------------------------------------------------------ the pages

    @Property(list, constant=True)
    def pages(self) -> list[dict[str, str]]:
        """The pages in the pane's order: `key`, `title` (a catalogue key), `icon` and `source` (addresses)."""
        return [
            {"key": page.key, "title": page.title, "icon": url("icons", page.icon), "source": url("pages", page.source)}
            for page in PAGES
        ]

    @Property(str, notify=pageChanged)
    def page(self) -> str:
        """The key of the page on screen."""
        return self._page

    @page.setter
    def page(self, key: str) -> None:
        if key != self._page and any(page.key == key for page in PAGES):
            self._page = key
            self.pageChanged.emit()

    @Property(int, notify=pageChanged)
    def pageIndex(self) -> int:
        return next(index for index, page in enumerate(PAGES) if page.key == self._page)

    # ------------------------------------------------------------------ the settings

    @property
    def settings(self) -> Settings:
        return self._settings

    @Property(str, notify=settingsChanged)
    def themeMode(self) -> str:
        """`system`, `light` or `dark`."""
        return self._settings.theme

    @themeMode.setter
    def themeMode(self, mode: str) -> None:
        if mode in THEMES:
            self._change(replace(self._settings, theme=mode))

    @Property(str, notify=settingsChanged)
    def accentColor(self) -> str:
        """`#rrggbb`, or empty for the palette's own accent."""
        return self._settings.accent_color

    @accentColor.setter
    def accentColor(self, colour: str) -> None:
        if not colour.strip() or colour_or_empty(colour):
            self._change(replace(self._settings, accent_color=colour_or_empty(colour)))

    @Property(str, notify=settingsChanged)
    def language(self) -> str:
        """`system`, `en` or `fr`."""
        return self._settings.language

    @language.setter
    def language(self, language: str) -> None:
        if language in LANGUAGE_SETTINGS:
            self._change(replace(self._settings, language=language))

    @Property(bool, notify=settingsChanged)
    def navFolded(self) -> bool:
        return self._settings.nav_folded

    @navFolded.setter
    def navFolded(self, folded: bool) -> None:
        self._change(replace(self._settings, nav_folded=bool(folded)))

    @Property(bool, notify=settingsChanged)
    def compact(self) -> bool:
        return self._settings.compact

    @compact.setter
    def compact(self, value: bool) -> None:
        self._change(replace(self._settings, compact=value))

    @Property(bool, notify=settingsChanged)
    def reduceMotion(self) -> bool:
        return self._settings.reduce_motion

    @reduceMotion.setter
    def reduceMotion(self, value: bool) -> None:
        self._change(replace(self._settings, reduce_motion=value))

    @Slot()
    def restoreDefaults(self) -> None:
        """Back to the default theme and accent; the language and the fold of the pane stay."""
        self._change(self._settings.restored())

    @Property(str, notify=languageChanged)
    def languageCode(self) -> str:
        """The language on screen (`en` or `fr`): what "system" comes down to."""
        return self._language

    @Property(list, constant=True)
    def languages(self) -> list[dict[str, str]]:
        """The languages to choose from, each named in its own words."""
        return [{"code": code, "name": LANGUAGE_NAMES[code]} for code in LANGUAGES]

    @Property(list, constant=True)
    def accents(self) -> list[str]:
        """The accent colours the Appearance page suggests."""
        return list(ACCENTS)

    @Property(str, constant=True)
    def settingsFile(self) -> str:
        return str(self._path)

    @Property(str, constant=True)
    def configVariable(self) -> str:
        return CONFIG_DIR_VARIABLE

    @Property(str, notify=saveErrorChanged)
    def saveError(self) -> str:
        """Why the settings could not be written, or empty."""
        return self._save_error

    def _change(self, settings: Settings) -> None:
        if settings == self._settings:
            return
        self._settings = settings
        self.theme.apply(settings.theme, settings.accent_color)
        self._apply_language()
        try:
            save(settings, self._path)
            error = ""
        except OSError as failure:
            error = failure.strerror or str(failure)
        if error != self._save_error:
            self._save_error = error
            self.saveErrorChanged.emit()
        self.settingsChanged.emit()

    def _apply_language(self) -> None:
        language = resolve(self._settings.language)
        if language != self._language:
            self._language = language
            self.texts.insert(texts(language))
            self.languageChanged.emit()
