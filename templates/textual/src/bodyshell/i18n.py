"""English and French texts.

Every text the interface shows is a key of `locales/en.toml` and `locales/fr.toml`, read with `t(key)`, the key of
`name` under `[table]` being `table.name`; a text that holds a value names it in braces (`{app}`, which
`t(key, app=...)` fills).
The two catalogues have the same keys: the tests fail when a key is missing from one, when the code asks for a key
neither has, or when a key is no longer used.

To add a language: copy `locales/en.toml` to `locales/<code>.toml`, translate it, add the code to `LANGUAGES` and its
name to `LANGUAGE_NAMES`, and the value to the settings' languages (`settings.LANGUAGES` in the template).
"""

from __future__ import annotations

import tomllib
from functools import cache
from importlib.resources import files
from typing import Any

LANGUAGES = ("en", "fr")
LANGUAGE_NAMES = {"en": "English", "fr": "Français"}
"""Each language in its own words, as the language list shows it."""

_current = "en"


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


def set_language(language: str) -> None:
    global _current
    _current = language if language in LANGUAGES else "en"


def current_language() -> str:
    return _current


def t(key: str, /, **values: object) -> str:
    """The text of a key in the current language (in English when the language lacks it, else the key itself)."""
    text = catalogue(_current).get(key) or catalogue("en").get(key) or key
    return text.format(**values) if values else text
