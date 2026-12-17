"""The user's settings: one `settings.toml` in the app's own folder.

`%APPDATA%\\bodyshell` on Windows, `~/Library/Application Support/bodyshell` on macOS, `$XDG_CONFIG_HOME/bodyshell`
or `~/.config/bodyshell` elsewhere; `BODYSHELL_CONFIG_DIR` points it at another folder. A missing or unreadable file
gives the defaults, a value the app does not know gives the default of that setting, and the file is written beside
itself first, then moved over, so that a crash never leaves half a file.
"""

from __future__ import annotations

import os
import re
import sys
import tomllib
from collections.abc import Mapping
from dataclasses import dataclass, replace
from pathlib import Path

from . import APP_SLUG, CONFIG_DIR_VARIABLE

FILE_NAME = "settings.toml"

THEMES = ("system", "light", "dark")
LANGUAGES = ("system", "en", "fr")
_COLOUR = re.compile(r"#[0-9a-f]{6}")


def colour_or_empty(value: object) -> str:
    """A colour as the file keeps it (`#rrggbb`, in lower case), or "" for anything else."""
    text = value.strip().lower() if isinstance(value, str) else ""
    return text if _COLOUR.fullmatch(text) else ""


@dataclass(frozen=True)
class Settings:
    theme: str = "system"
    """`system`, `light` or `dark`."""
    accent_color: str = ""
    """Empty for the theme's own accent colour, or `#rrggbb`."""
    language: str = "system"
    """`system`, `en` or `fr`."""
    nav_folded: bool = False
    """Whether the navigation pane is folded to its icons."""
    compact: bool = False
    """Use smaller gaps without shrinking the controls."""
    reduce_motion: bool = False
    """Skip page and navigation pane transitions."""

    def restored(self) -> Settings:
        """The defaults, keeping the language and the fold of the pane (Appearance, "Restore the defaults")."""
        return replace(Settings(), language=self.language, nav_folded=self.nav_folded)


def config_dir(environ: Mapping[str, str] = os.environ, platform: str = sys.platform) -> Path:
    """The folder that holds `settings.toml`: the app's own, named after it."""
    override = environ.get(CONFIG_DIR_VARIABLE, "").strip()
    if override:
        return Path(override).expanduser()
    if platform == "win32":
        appdata = environ.get("APPDATA", "").strip()
        base = Path(appdata) if appdata else Path.home() / "AppData" / "Roaming"
    elif platform == "darwin":
        base = Path.home() / "Library" / "Application Support"
    else:
        xdg = environ.get("XDG_CONFIG_HOME", "").strip()
        base = Path(xdg) if xdg and Path(xdg).is_absolute() else Path.home() / ".config"
    return base / APP_SLUG


def settings_path(environ: Mapping[str, str] = os.environ, platform: str = sys.platform) -> Path:
    return config_dir(environ, platform) / FILE_NAME


def load(path: Path) -> Settings:
    """The settings of a file; the defaults for whatever is missing, unreadable or unknown."""
    try:
        with path.open("rb") as file:
            data = tomllib.load(file)
    except (OSError, tomllib.TOMLDecodeError, UnicodeDecodeError):
        return Settings()
    default = Settings()

    def pick(key: str, allowed: tuple[str, ...]) -> str:
        value = data.get(key)
        return value if isinstance(value, str) and value in allowed else getattr(default, key)

    folded = data.get("nav_folded")
    return Settings(
        theme=pick("theme", THEMES),
        accent_color=colour_or_empty(data.get("accent_color")),
        language=pick("language", LANGUAGES),
        nav_folded=folded if isinstance(folded, bool) else default.nav_folded,
        compact=data.get("compact") is True,
        reduce_motion=data.get("reduce_motion") is True,
    )


def dumps(settings: Settings) -> str:
    """The file's text, each line with the values it takes."""
    lines = [
        (f'theme = "{settings.theme}"', "# system, light, dark"),
        (f'accent_color = "{settings.accent_color}"', '# empty for the theme\'s own colour, or "#rrggbb"'),
        (f'language = "{settings.language}"', "# system, en, fr"),
        (f"nav_folded = {'true' if settings.nav_folded else 'false'}", "# whether the navigation pane is folded"),
        (f"compact = {'true' if settings.compact else 'false'}", "# compact page spacing"),
        (f"reduce_motion = {'true' if settings.reduce_motion else 'false'}", "# disable page transitions"),
    ]
    width = max(len(code) for code, _ in lines) + 2
    return "".join(f"{code.ljust(width)}{comment}\n" for code, comment in lines)


def save(settings: Settings, path: Path) -> None:
    """Writes the file beside itself, then moves it over the old one."""
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.tmp")
    temporary.write_text(dumps(settings), encoding="utf-8", newline="\n")
    os.replace(temporary, path)
