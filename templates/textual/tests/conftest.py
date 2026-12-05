"""What every test shares: a clean environment, a way to read the screen as text, and a way to wait for a condition
rather than for a fixed time."""

from __future__ import annotations

from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from textual.app import App
from textual.pilot import Pilot
from textual.strip import Strip

from bodyshell import ASCII_VARIABLE, CONFIG_DIR_VARIABLE
from bodyshell.i18n import set_language


@pytest.fixture(autouse=True)
def environment(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Iterator[Path]:
    """A settings folder of the test's own, English, truecolor, Unicode; yields the settings folder."""
    config = tmp_path / "config"
    monkeypatch.setenv(CONFIG_DIR_VARIABLE, str(config))
    monkeypatch.setenv("LANG", "en_US.UTF-8")
    monkeypatch.setenv("COLORTERM", "truecolor")
    for name in ("LC_ALL", "LC_MESSAGES", "NO_COLOR", ASCII_VARIABLE, "TEXTUAL_COLOR_SYSTEM", "COLORFGBG", "TERM", "WT_SESSION"):
        monkeypatch.delenv(name, raising=False)
    yield config
    set_language("en")


def strips(app: App[object]) -> list[Strip]:
    """The lines of the screen as Textual draws them, with their styles."""
    return app.screen._compositor.render_strips()


def screen_lines(app: App[object]) -> list[str]:
    """The lines of the screen as text."""
    return [strip.text for strip in strips(app)]


def screen_text(app: App[object]) -> str:
    return "\n".join(screen_lines(app))


async def wait_for(pilot: Pilot[object], condition: Callable[[], object], seconds: float = 5.0) -> bool:
    """Lets the app run until `condition()` holds, `seconds` at most: a busy machine may take more than one frame,
    and a test that waits for a fixed time fails there now and then."""
    for _ in range(int(seconds / 0.02)):
        if condition():
            return True
        await pilot.pause(0.02)
    return bool(condition())
