"""Bodyshell, a desktop app on Qt Quick and PySide6.

The names below are the app's identity: create-bodyshell rewrote them when it made this project, and they are the
first place to look when renaming it (README, "Renaming the app").
"""

from importlib.metadata import PackageNotFoundError, version

APP_NAME = "Bodyshell"
"""The name the app shows: window title, navigation pane, About page."""

APP_SLUG = "bodyshell"
"""The name of the distribution, of the command and of the settings folder."""

APP_ID = "com.example.bodyshell"
"""The app's identifier: Windows groups taskbar buttons by it, Linux desktops find the app's icon by it."""

CONFIG_DIR_VARIABLE = "BODYSHELL_CONFIG_DIR"
"""An environment variable that points the settings at another folder (the tests use it)."""

try:
    __version__ = version(APP_SLUG)
except PackageNotFoundError:  # running from a copy of the sources that was never installed
    __version__ = "0.0.0"
