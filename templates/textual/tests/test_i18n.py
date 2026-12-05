"""English and French: every text of the interface in both languages, and the language choice."""

from __future__ import annotations

import re
import string
from pathlib import Path

import pytest
from conftest import screen_lines

import bodyshell
from bodyshell.app import ShellApp
from bodyshell.i18n import LANGUAGES, catalogue
from bodyshell.pages import PAGES
from bodyshell.settings import load

PACKAGE = Path(bodyshell.__file__).parent
SOURCES = "\n".join(path.read_text(encoding="utf-8") for path in PACKAGE.rglob("*.py"))


def fields(text: str) -> set[str]:
    return {name for _, name, _, _ in string.Formatter().parse(text) if name}


def test_every_text_exists_in_both_languages() -> None:
    english, french = catalogue("en"), catalogue("fr")
    assert english, "the English catalogue is empty"
    assert sorted(set(english) - set(french)) == [], "texts without their French"
    assert sorted(set(french) - set(english)) == [], "French texts with no English"
    for key in english:
        assert english[key].strip() and french[key].strip(), key
        assert fields(english[key]) == fields(french[key]), key


def test_every_text_the_code_asks_for_exists() -> None:
    asked = set(re.findall(r"""\bt\(\s*["'](\w+\.[\w.]+)["']""", SOURCES))
    assert asked, "no call to t() found"
    assert sorted(asked - set(catalogue("en"))) == []


def test_every_text_of_the_catalogues_is_used() -> None:
    unused = [key for key in catalogue("en") if f'"{key}"' not in SOURCES and f"'{key}'" not in SOURCES]
    assert unused == []


def test_every_language_has_its_catalogue() -> None:
    for language in LANGUAGES:
        assert catalogue(language)


async def test_english_by_default() -> None:
    app = ShellApp()
    async with app.run_test():
        assert "Home" in screen_lines(app)[0]


async def test_system_follows_lang(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("LANG", "fr_FR.UTF-8")
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.pause()
        lines = screen_lines(app)
        assert "Accueil" in lines[0] and "Français" in lines[0]
        assert lines[1].startswith("┌─ Pages ")
        assert "aide" in lines[-1] and "quitter" in lines[-1]


async def test_the_language_changes_at_once_from_the_appearance_page(environment: Path) -> None:
    app = ShellApp()
    async with app.run_test(size=(100, 30)) as pilot:
        await pilot.press(str([p for p, _ in PAGES].index("appearance") + 1))
        app.query_one("#language").focus()
        await pilot.press("enter")  # opens the list: System, English, Français
        await pilot.press("down", "down", "enter")
        await pilot.pause()
        assert "Apparence" in screen_lines(app)[0]
        assert "Thème" in "\n".join(screen_lines(app))
        assert app.focused is not None and app.focused.id == "language"
        await pilot.press("left")  # back to English without opening the list
        await pilot.pause()
        assert "Appearance" in screen_lines(app)[0]
    assert load(environment / "settings.toml").language == "en"
