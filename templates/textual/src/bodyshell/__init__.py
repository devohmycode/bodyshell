"""Bodyshell, a terminal app on Textual.

The names below are the app's identity: create-bodyshell rewrote them when it made this project, and they are the
first place to look when renaming it (README, "Renaming the app").
"""

from importlib.metadata import PackageNotFoundError, version

APP_NAME = "Bodyshell"
"""The name the app shows: header, help, About page."""

APP_MARK = "B"
"""The one-letter mark at the left of the header."""

APP_SLUG = "bodyshell"
"""The name of the distribution, of the command and of the settings folder."""

CONFIG_DIR_VARIABLE = "BODYSHELL_CONFIG_DIR"
"""An environment variable that points the settings at another folder (tests use it)."""

ASCII_VARIABLE = "BODYSHELL_ASCII"
"""An environment variable that, set to 1, draws with ASCII symbols whatever the setting says."""

try:
    __version__ = version(APP_SLUG)
except PackageNotFoundError:  # running from a copy of the sources that was never installed
    __version__ = "0.0.0"
