"""English and French texts.

Every text the interface shows is a key of `locales/en.toml` and `locales/fr.toml`. The QML reads it from the `tr`
map (`text: tr[...]` with the key, `home.title` for `title` under `[home]`), which `Shell` fills again when the
language changes: every text on screen follows at once. A text that holds a value marks its place with `%1`, which
`.arg(value)` fills in the QML.

The two catalogues have the same keys: the tests fail when a key is missing from one, when the QML asks for a key
neither has, when a key is no longer used, or when the QML holds a text of its own.

To add a language: copy `locales/en.toml` to `locales/<code>.toml`, translate it, add the code to `LANGUAGES` and
its name to `LANGUAGE_NAMES`, and, in this app, the value to `settings.LANGUAGES`.
"""

from __future__ import annotations

import tomllib
from functools import cache
from importlib.resources import files
from typing import Any

from PySide6.QtCore import QCoreApplication, QLibraryInfo, QLocale, QObject, QTranslator
from PySide6.QtQml import QQmlPropertyMap

LANGUAGES = ("en", "fr")
LANGUAGE_NAMES = {"en": "English", "fr": "Français"}
"""Each language in its own words, as the language list shows it."""


def _flatten(table: dict[str, Any], prefix: str = "") -> dict[str, str]:
    flat: dict[str, str] = {}
    for key, value in table.items():
        name = f"{prefix}{key}"
        if isinstance(value, dict):
            flat.update(_flatten(value, f"{name}."))
        else:
            flat[name] = str(value)
    return flat


@cache
def catalogue(language: str) -> dict[str, str]:
    """Every text of a language, by its dotted key (`page.home`)."""
    text = files(__package__).joinpath("locales", f"{language}.toml").read_text(encoding="utf-8")
    return _flatten(tomllib.loads(text))


def texts(language: str) -> dict[str, str]:
    """What the `tr` map holds for a language: its catalogue, a missing text taking its English."""
    return {**catalogue("en"), **catalogue(language)}


def text_map(language: str | None = None, parent: QObject | None = None) -> QQmlPropertyMap:
    """The `tr` map the QML reads, with the texts of a language when one is given (`ui.expose` hands it to the
    QML). `insert(texts(other))` turns every text on screen to another language at once."""
    texts_map = QQmlPropertyMap.create(parent)
    if language is not None:
        texts_map.insert(texts(language))
    return texts_map


def system_languages() -> list[str]:
    """The languages the system asks for, the preferred one first, as Qt reports them (`fr-FR`, `en-US`)."""
    return list(QLocale.system().uiLanguages())


def resolve(setting: str) -> str:
    """The language a setting stands for: itself, or for "system" the first of the system's that has a catalogue."""
    if setting in LANGUAGES:
        return setting
    for tag in system_languages():
        code = tag.replace("_", "-").split("-")[0].lower()
        if code in LANGUAGES:
            return code
    return "en"


class QtTexts:
    """Qt's own texts in the app's language, where Qt has them: the buttons of a standard dialog, Qt's own dialogs.

    They come from the catalogues Qt ships (`qtbase_fr.qm`, `qtdeclarative_fr.qm`); English is Qt's source language
    and needs none. What these catalogues lack stays in English: in Qt 6.12, the menu of a text field.
    """

    def __init__(self) -> None:
        self._installed: list[QTranslator] = []

    def use(self, language: str) -> None:
        for translator in self._installed:
            QCoreApplication.removeTranslator(translator)
        self._installed.clear()
        if language == "en":
            return
        folder = QLibraryInfo.path(QLibraryInfo.LibraryPath.TranslationsPath)
        for name in ("qtbase", "qtdeclarative"):
            translator = QTranslator()
            if translator.load(f"{name}_{language}", folder):
                QCoreApplication.installTranslator(translator)
                self._installed.append(translator)
