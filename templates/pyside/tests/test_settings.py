"""settings.toml: where it lives, what a broken file gives, and that a change is found at the next launch."""

from __future__ import annotations

from collections.abc import Callable
from pathlib import Path

from conftest import click, find, focus, press, type_text, wait_until
from PySide6.QtCore import Qt

from bodyshell import APP_SLUG, CONFIG_DIR_VARIABLE
from bodyshell.app import Running
from bodyshell.settings import Settings, config_dir, dumps, load, save, settings_path
from bodyshell.theme import ACCENTS

OpenApp = Callable[..., Running]


def test_the_folder_of_each_system_carries_the_app_name(tmp_path: Path) -> None:
    assert config_dir({"APPDATA": str(tmp_path)}, "win32") == tmp_path / APP_SLUG
    assert config_dir({"XDG_CONFIG_HOME": str(tmp_path)}, "linux") == tmp_path / APP_SLUG
    assert config_dir({}, "linux") == Path.home() / ".config" / APP_SLUG
    assert config_dir({"XDG_CONFIG_HOME": "relative/path"}, "linux") == Path.home() / ".config" / APP_SLUG
    assert config_dir({}, "darwin") == Path.home() / "Library" / "Application Support" / APP_SLUG
    assert settings_path({"APPDATA": str(tmp_path)}, "win32") == tmp_path / APP_SLUG / "settings.toml"


def test_the_variable_points_the_settings_elsewhere(tmp_path: Path) -> None:
    assert config_dir({CONFIG_DIR_VARIABLE: str(tmp_path), "APPDATA": "C:/elsewhere"}, "win32") == tmp_path


def test_a_missing_file_gives_the_defaults(tmp_path: Path) -> None:
    assert load(tmp_path / "settings.toml") == Settings()
    assert Settings() == Settings(theme="system", accent_color="", language="system", nav_folded=False)


def test_an_unreadable_file_gives_the_defaults(tmp_path: Path) -> None:
    path = tmp_path / "settings.toml"
    path.write_text('theme = "dark\nthis is not TOML', encoding="utf-8")
    assert load(path) == Settings()
    path.write_bytes(b"\xff\xfe\x00")
    assert load(path) == Settings()


def test_an_unknown_value_gives_the_default_of_that_setting(tmp_path: Path) -> None:
    path = tmp_path / "settings.toml"
    path.write_text('theme = "purple"\naccent_color = "red"\nlanguage = "fr"\nnav_folded = "yes"\n', encoding="utf-8")
    assert load(path) == Settings(theme="system", accent_color="", language="fr", nav_folded=False)
    path.write_text('theme = 3\naccent_color = "#A83271"\nnav_folded = true\n', encoding="utf-8")
    assert load(path) == Settings(theme="system", accent_color="#a83271", language="system", nav_folded=True)


def test_the_file_is_read_back_as_written(tmp_path: Path) -> None:
    path = tmp_path / "nested" / "settings.toml"
    settings = Settings(theme="light", accent_color="#2e7d46", language="fr", nav_folded=True)
    save(settings, path)
    assert load(path) == settings
    assert path.read_text(encoding="utf-8") == dumps(settings)
    assert 'theme = "light"' in dumps(settings) and "# system, light, dark" in dumps(settings)
    assert 'accent_color = "#2e7d46"' in dumps(settings) and "nav_folded = true" in dumps(settings)
    # Written beside itself, then moved over: nothing else is left in the folder.
    assert [entry.name for entry in path.parent.iterdir()] == ["settings.toml"]


def test_restoring_the_defaults_keeps_the_language_and_the_pane() -> None:
    changed = Settings(theme="light", accent_color="#2e7d46", language="fr", nav_folded=True)
    assert changed.restored() == Settings(theme="system", accent_color="", language="fr", nav_folded=True)


def test_a_changed_setting_is_found_at_the_next_launch(open_app: OpenApp, environment: Path) -> None:
    app = open_app()
    app.shell.page = "appearance"
    dark = find(app.window, "theme-dark")
    wait_until(dark.isVisible)
    click(app.window, dark)
    wait_until(lambda: app.shell.themeMode == "dark", "the dark theme")
    click(app.window, find(app.window, f"accent-{ACCENTS[2][1:]}"))
    wait_until(lambda: app.shell.accentColor == ACCENTS[2], "the accent colour")

    file = environment / "settings.toml"
    text = file.read_text(encoding="utf-8")
    assert 'theme = "dark"' in text and f'accent_color = "{ACCENTS[2]}"' in text
    assert load(file) == Settings(theme="dark", accent_color=ACCENTS[2])

    again = open_app()
    assert again.shell.settings == Settings(theme="dark", accent_color=ACCENTS[2])
    assert again.shell.theme.dark
    again.shell.page = "appearance"
    assert find(again.window, "theme-dark").property("checked") is True
    assert find(again.window, f"accent-{ACCENTS[2][1:]}").property("selected") is True
    assert find(again.window, "accent-code").property("text") == ACCENTS[2]


def test_an_accent_colour_typed_as_a_code(open_app: OpenApp, environment: Path) -> None:
    app = open_app()
    app.shell.page = "appearance"
    code = find(app.window, "accent-code")
    wait_until(code.isVisible)
    focus(code)
    type_text(app.window, "#2E7D46")
    press(app.window, Qt.Key.Key_Return)
    wait_until(lambda: app.shell.accentColor == "#2e7d46", "the typed accent colour")
    assert code.property("text") == "#2e7d46"
    assert load(environment / "settings.toml").accent_color == "#2e7d46"

    # Half a code is not a colour: the setting stays, and the field shows it again once left.
    press(app.window, Qt.Key.Key_Backspace)
    press(app.window, Qt.Key.Key_Tab)
    wait_until(lambda: code.property("text") == "#2e7d46", "the field back to the setting")
    assert app.shell.accentColor == "#2e7d46"

    # The theme's own colour clears the code.
    own = find(app.window, "accent-own")
    focus(own)
    press(app.window, Qt.Key.Key_Space)
    wait_until(lambda: app.shell.accentColor == "", "the theme's own accent")
    assert own.property("selected") is True and code.property("text") == ""


def test_restore_the_defaults_asks_first(open_app: OpenApp, environment: Path) -> None:
    file = environment / "settings.toml"
    save(Settings(theme="dark", accent_color="#a83271", language="en", nav_folded=True), file)
    app = open_app()
    app.shell.page = "appearance"
    restore = find(app.window, "restore")
    wait_until(restore.isVisible)

    # Escape cancels, and nothing changes.
    focus(restore)
    press(app.window, Qt.Key.Key_Return)
    wait_until(lambda: find(app.window, "dialog-cancel").hasActiveFocus(), "the dialog open, on Cancel")
    press(app.window, Qt.Key.Key_Escape)
    wait_until(restore.hasActiveFocus, "the focus back on the button")
    assert app.shell.settings == Settings(theme="dark", accent_color="#a83271", language="en", nav_folded=True)

    # Tab to "Restore", Enter: the theme and the accent go back, the language and the pane stay.
    press(app.window, Qt.Key.Key_Space)
    wait_until(lambda: find(app.window, "dialog-cancel").hasActiveFocus(), "the dialog open again")
    press(app.window, Qt.Key.Key_Tab)
    wait_until(lambda: find(app.window, "dialog-confirm").hasActiveFocus(), "the focus on Restore")
    press(app.window, Qt.Key.Key_Return)
    wait_until(lambda: app.shell.settings == Settings(language="en", nav_folded=True), "the defaults")
    assert find(app.window, "theme-system").property("checked") is True
    assert not app.shell.theme.dark
    assert load(file) == Settings(language="en", nav_folded=True)


def test_a_folder_that_cannot_be_written_is_told(open_app: OpenApp, environment: Path) -> None:
    environment.parent.mkdir(parents=True, exist_ok=True)
    environment.write_text("a file where the settings folder should be", encoding="utf-8")
    app = open_app()
    app.shell.page = "appearance"
    app.shell.themeMode = "dark"
    assert app.shell.themeMode == "dark"  # the setting holds for this launch
    error = find(app.window, "save-error")
    wait_until(error.isVisible, "the notice")
    assert app.shell.saveError and app.shell.saveError in error.property("text")
