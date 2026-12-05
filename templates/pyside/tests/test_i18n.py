"""English and French: every text of the interface in both languages, none written in the QML, and the choice."""

from __future__ import annotations

import re
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from conftest import find, focus, page, press, wait_until
from PySide6.QtCore import QCoreApplication, QLibraryInfo, Qt

from bodyshell import i18n
from bodyshell.app import Running
from bodyshell.i18n import LANGUAGE_NAMES, LANGUAGES, catalogue, resolve, texts
from bodyshell.pages import PAGES
from bodyshell.settings import Settings, load, save
from bodyshell.shell import QML_DIR

OpenApp = Callable[..., Running]

QML = {path.relative_to(QML_DIR).as_posix(): path.read_text(encoding="utf-8") for path in sorted(QML_DIR.rglob("*.qml"))}
PYTHON = "\n".join(path.read_text(encoding="utf-8") for path in sorted(QML_DIR.parent.glob("*.py")))

# What a string of the QML may be when it is not a key of the catalogues: a value for the code, written in lower
# case without a space (an object name, a file, a setting's value, a key sequence), or a sign without a letter.
CODE = re.compile(r"[a-z0-9#%./:+_-]*")
# Properties that show their value to the user: a string written straight into one holds no letter.
SHOWN = re.compile(r"\b(?:text|title|placeholderText|message|confirmText|cancelText|label|hint|intro)\s*:\s*$")


def strings(source: str) -> Iterator[tuple[str, str, int]]:
    """Each string of a QML source, its kind and its line.

    The kinds: `key` for the key in `tr["key"]`, `shown` for a string given straight to a property the user reads
    (`text: "..."`), `code` for any other.
    """
    index, line = 0, 1
    while index < len(source):
        character = source[index]
        if source.startswith("//", index):
            end = source.find("\n", index)
            index = len(source) if end < 0 else end
        elif source.startswith("/*", index):
            end = source.find("*/", index + 2)
            end = len(source) if end < 0 else end + 2
            line += source.count("\n", index, end)
            index = end
        elif character in "\"'":
            end = index + 1
            while end < len(source) and source[end] != character:
                end += 2 if source[end] == "\\" else 1
            before = source[:index]
            if before.rstrip().endswith("tr[") and source[end + 1 :].lstrip().startswith("]"):
                kind = "key"
            elif SHOWN.search(before):
                kind = "shown"
            else:
                kind = "code"
            yield source[index + 1 : end], kind, line
            index = end + 1
        else:
            line += character == "\n"
            index += 1


def has_letter(value: str) -> bool:
    return any(character.isalpha() for character in value)


def placeholders(text: str) -> list[str]:
    return sorted(re.findall(r"%\d", text))


def test_every_text_exists_in_both_languages() -> None:
    english, french = catalogue("en"), catalogue("fr")
    assert english, "the English catalogue is empty"
    assert sorted(set(english) - set(french)) == [], "texts without their French"
    assert sorted(set(french) - set(english)) == [], "French texts with no English"
    for key in english:
        assert english[key].strip() and french[key].strip(), key
        assert placeholders(english[key]) == placeholders(french[key]), key


def test_every_language_has_its_catalogue_and_its_name() -> None:
    for language in LANGUAGES:
        assert catalogue(language) and LANGUAGE_NAMES[language]
        assert set(texts(language)) == set(catalogue("en"))


def test_every_text_the_interface_asks_for_exists() -> None:
    assert QML, "no QML file found"
    asked = {(name, value) for name, source in QML.items() for value, kind, _ in strings(source) if kind == "key"}
    assert asked, "no tr[...] found in the QML"
    assert sorted(f"{name}: {key}" for name, key in asked if key not in catalogue("en")) == []
    assert [entry.title for entry in PAGES if entry.title not in catalogue("en")] == []


def test_every_text_of_the_catalogues_is_used() -> None:
    asked = {value for source in QML.values() for value, kind, _ in strings(source) if kind == "key"}
    unused = [key for key in catalogue("en") if key not in asked and f'"{key}"' not in PYTHON]
    assert unused == []


def test_the_qml_holds_no_text_of_its_own() -> None:
    written = [
        f"{name}:{line}: {value!r}"
        for name, source in QML.items()
        for value, kind, line in strings(source)
        if has_letter(value) and (kind == "shown" or (kind == "code" and not CODE.fullmatch(value)))
    ]
    assert written == [], "texts written in the QML: give each a key in locales/en.toml and fr.toml, read as tr[key]"


def test_the_check_finds_a_text_written_in_the_qml() -> None:
    source = 'Label { text: "Hello" } // "a comment"\nButton { text: tr["page.home"]; objectName: "save"; title: "ok" }'
    assert list(strings(source)) == [("Hello", "shown", 1), ("page.home", "key", 2), ("save", "code", 2), ("ok", "shown", 2)]
    source = '/* "hidden"\n */ Label { text: "•"; property string mode: "Dark" }'
    assert list(strings(source)) == [("•", "shown", 2), ("Dark", "code", 2)]
    assert not CODE.fullmatch("Dark") and not CODE.fullmatch("two words")
    assert CODE.fullmatch("save") and CODE.fullmatch("../icons/app.png") and CODE.fullmatch("ctrl+b")
    assert has_letter("ok") and not has_letter("•") and not has_letter("%1 %")


def test_the_first_language_of_the_system_that_the_app_speaks(monkeypatch: pytest.MonkeyPatch) -> None:
    for system, expected in ((["fr-FR", "en-US"], "fr"), (["de-DE", "fr_CA", "en-US"], "fr"), (["de-DE"], "en"), ([], "en")):
        monkeypatch.setattr(i18n, "system_languages", lambda system=system: system)
        assert resolve("system") == expected
        assert resolve("en") == "en" and resolve("fr") == "fr"
        assert resolve("xx") == expected  # a value the app does not know follows the system


def test_english_when_the_system_speaks_another_language(open_app: OpenApp, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(i18n, "system_languages", lambda: ["de-DE"])
    app = open_app()
    assert app.shell.languageCode == "en"
    assert find(app.window, "nav-home").property("text") == "Home"


def test_system_follows_the_device(open_app: OpenApp, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(i18n, "system_languages", lambda: ["fr-FR", "en-US"])
    app = open_app()
    assert app.shell.language == "system" and app.shell.languageCode == "fr"
    assert find(app.window, "nav-home").property("text") == "Accueil"
    assert find(page(app.window, "about"), "page-title").property("text") == "À propos"


def test_the_language_changes_at_once_from_the_appearance_page(open_app: OpenApp, environment: Path) -> None:
    app = open_app()
    app.shell.page = "appearance"
    home = find(app.window, "nav-home")
    title = find(page(app.window, "appearance"), "page-title")
    language = find(app.window, "language")
    wait_until(language.isVisible)
    assert language.property("currentValue") == "system" and language.property("count") == 1 + len(LANGUAGES)
    assert (home.property("text"), title.property("text")) == ("Home", "Appearance")

    focus(language)
    press(app.window, Qt.Key.Key_Down)  # System, English, Français
    press(app.window, Qt.Key.Key_Down)
    wait_until(lambda: app.shell.language == "fr", "French chosen")
    wait_until(lambda: (home.property("text"), title.property("text")) == ("Accueil", "Apparence"), "French texts")
    assert find(app.window, "theme-dark").property("text") == "Sombre"
    assert language.property("currentValue") == "fr" and language.property("displayText") == "Français"
    assert language.hasActiveFocus()
    assert load(environment / "settings.toml").language == "fr"

    press(app.window, Qt.Key.Key_Up)
    wait_until(lambda: home.property("text") == "Home", "English texts")
    assert language.property("currentValue") == "en"
    assert load(environment / "settings.toml").language == "en"


def test_the_language_is_found_at_the_next_launch(open_app: OpenApp, environment: Path) -> None:
    save(Settings(language="fr"), environment / "settings.toml")
    app = open_app()
    assert app.shell.languageCode == "fr"
    assert find(app.window, "nav-about").property("text") == "À propos"
    assert find(app.window, "language").property("currentValue") == "fr"


def test_the_texts_of_qt_follow_the_language(open_app: OpenApp) -> None:
    folder = Path(QLibraryInfo.path(QLibraryInfo.LibraryPath.TranslationsPath))
    if not (folder / "qtbase_fr.qm").is_file():
        pytest.skip("this Qt comes without its French catalogue")
    app = open_app()
    assert QCoreApplication.translate("QPlatformTheme", "Cancel") == "Cancel"
    app.shell.language = "fr"
    assert QCoreApplication.translate("QPlatformTheme", "Cancel") == "Annuler"
    app.shell.language = "en"
    assert QCoreApplication.translate("QPlatformTheme", "Cancel") == "Cancel"
