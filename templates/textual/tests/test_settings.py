"""settings.toml: where it lives, what a broken file gives, and that a change is found at the next launch."""

from __future__ import annotations

from pathlib import Path

from bodyshell import APP_SLUG, CONFIG_DIR_VARIABLE
from bodyshell.app import ShellApp
from bodyshell.pages import PAGES
from bodyshell.settings import Settings, config_dir, dumps, load, save


def test_the_folder_of_each_system(tmp_path: Path) -> None:
    assert config_dir({"APPDATA": str(tmp_path)}, "win32") == tmp_path / APP_SLUG
    assert config_dir({"XDG_CONFIG_HOME": str(tmp_path)}, "linux") == tmp_path / APP_SLUG
    assert config_dir({}, "linux") == Path.home() / ".config" / APP_SLUG
    assert config_dir({"XDG_CONFIG_HOME": "relative/path"}, "linux") == Path.home() / ".config" / APP_SLUG
    assert config_dir({}, "darwin") == Path.home() / "Library" / "Application Support" / APP_SLUG


def test_the_variable_points_the_settings_elsewhere(tmp_path: Path) -> None:
    assert config_dir({CONFIG_DIR_VARIABLE: str(tmp_path), "APPDATA": "C:/elsewhere"}, "win32") == tmp_path


def test_a_missing_file_gives_the_defaults(tmp_path: Path) -> None:
    assert load(tmp_path / "settings.toml") == Settings()


def test_an_unreadable_file_gives_the_defaults(tmp_path: Path) -> None:
    path = tmp_path / "settings.toml"
    path.write_text('theme = "dark\nthis is not TOML', encoding="utf-8")
    assert load(path) == Settings()
    path.write_bytes(b"\xff\xfe\x00")
    assert load(path) == Settings()


def test_an_unknown_value_gives_the_default_of_that_setting(tmp_path: Path) -> None:
    path = tmp_path / "settings.toml"
    path.write_text('theme = "purple"\nlanguage = "fr"\nsymbols = 3\npane = "yes"\n', encoding="utf-8")
    assert load(path) == Settings(theme="system", language="fr", symbols="unicode", pane=True)


def test_the_file_is_read_back_as_written(tmp_path: Path) -> None:
    path = tmp_path / "nested" / "settings.toml"
    settings = Settings(theme="light", language="fr", symbols="ascii", pane=False)
    save(settings, path)
    assert load(path) == settings
    assert path.read_text(encoding="utf-8") == dumps(settings)
    assert 'theme = "light"' in dumps(settings) and "# system, dark, light" in dumps(settings)
    # Written beside itself, then moved over: nothing else is left in the folder.
    assert [p.name for p in path.parent.iterdir()] == ["settings.toml"]


def test_restoring_the_defaults_keeps_the_language_and_the_pane() -> None:
    changed = Settings(theme="light", language="fr", symbols="ascii", pane=False)
    assert changed.restored() == Settings(theme="system", language="fr", symbols="unicode", pane=False)


async def test_a_changed_setting_is_found_at_the_next_launch(environment: Path) -> None:
    appearance = str([p for p, _ in PAGES].index("appearance") + 1)
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(appearance, "tab")  # the focus on the theme: System, Dark, Light
        await pilot.press("right", "right")
        assert app.theme == "shell-light"
    file = environment / "settings.toml"
    assert 'theme = "light"' in file.read_text(encoding="utf-8")
    assert load(file).theme == "light"

    again = ShellApp()
    async with again.run_test() as pilot:
        await pilot.press(appearance)
        assert again.settings.theme == "light"
        assert again.theme == "shell-light"
        assert again.query_one("#theme").value == "light"  # type: ignore[attr-defined]


async def test_restore_the_defaults_from_the_appearance_page(environment: Path) -> None:
    save(Settings(theme="light", language="en", symbols="ascii", pane=True), environment / "settings.toml")
    app = ShellApp()
    async with app.run_test() as pilot:
        await pilot.press(str([p for p, _ in PAGES].index("appearance") + 1))
        app.query_one("#restore").focus()
        await pilot.press("enter")
        await pilot.pause()
        assert app.settings == Settings(theme="system", language="en", symbols="unicode", pane=True)
        assert app.query_one("#theme").value == "system"  # type: ignore[attr-defined]
        assert app.focused is not None and app.focused.id == "restore"
    assert load(environment / "settings.toml") == Settings(language="en")
