"""What every test shares: Qt without a screen, a settings folder of the test's own, ways to drive the window.

The tests run on Qt's `offscreen` platform, so no window appears and none is needed (set `QT_QPA_PLATFORM` to watch
them on screen). A test fails when the QML gives a warning while it runs: a text that is missing, a binding that
loops, a property that does not exist.
"""

from __future__ import annotations

import os
import sys
import time
from collections.abc import Callable, Iterator
from pathlib import Path

# Before Qt is loaded: no screen, the renderer that needs no graphics card, no compiled QML left in the user's
# cache folder, and on Windows the system's fonts (the offscreen platform has none of its own there).
os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
os.environ.setdefault("QT_QUICK_BACKEND", "software")
os.environ.setdefault("QML_DISABLE_DISK_CACHE", "1")
if sys.platform == "win32" and os.environ["QT_QPA_PLATFORM"] == "offscreen":
    os.environ.setdefault("QT_QPA_FONTDIR", str(Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"))

import pytest
from PySide6.QtCore import QCoreApplication, QPointF, Qt, QtMsgType, qInstallMessageHandler
from PySide6.QtGui import QGuiApplication
from PySide6.QtQml import QQmlExpression, qmlContext
from PySide6.QtQuick import QQuickItem, QQuickWindow
from PySide6.QtTest import QTest

from bodyshell import CONFIG_DIR_VARIABLE, i18n, theme
from bodyshell.app import Running, application, launch

TIMEOUT = 15.0
"""Seconds a test waits for the window to reach a state before it fails; a busy machine needs the margin."""

_warnings: list[str] = []


def _collect(kind: QtMsgType, _context: object, text: str) -> None:
    """Shows what Qt prints, and keeps the warnings of the QML: they name their file (`.../HomePage.qml:12: ...`).

    Qt's other warnings speak of the machine (a font folder, a session bus) and fail nothing.
    """
    print(text, file=sys.stderr)
    if kind != QtMsgType.QtDebugMsg and kind != QtMsgType.QtInfoMsg and ".qml" in text:
        _warnings.append(text)


@pytest.fixture(scope="session", autouse=True)
def qt() -> QGuiApplication:
    """The Qt application, one for the whole run."""
    qInstallMessageHandler(_collect)
    return application()


@pytest.fixture(autouse=True)
def environment(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Iterator[Path]:
    """A settings folder of the test's own, on a system that speaks English and asks for light colours and motion.

    Yields the settings folder. Fails the test when the QML gave a warning.
    """
    config = tmp_path / "config"
    monkeypatch.setenv(CONFIG_DIR_VARIABLE, str(config))
    monkeypatch.setattr(i18n, "system_languages", lambda: ["en-US"])
    monkeypatch.setattr(theme, "system_is_dark", lambda: False)
    monkeypatch.setattr(theme, "system_reduces_motion", lambda: False)
    _warnings.clear()
    yield config
    assert _warnings == [], "the QML gave warnings"


@pytest.fixture
def open_app() -> Iterator[Callable[..., Running]]:
    """Opens the app's window on the test's settings folder; every window is closed after the test."""
    opened: list[Running] = []

    def open_one(width: int = 1100, height: int = 760) -> Running:
        running = launch()
        opened.append(running)
        running.window.resize(width, height)
        assert QTest.qWaitForWindowExposed(running.window, int(TIMEOUT * 1000))
        running.window.requestActivate()
        wait_until(lambda: QGuiApplication.focusWindow() is running.window, "the window to be active")
        return running

    yield open_one
    for running in opened:
        running.close()
    QCoreApplication.processEvents()


def wait_until(condition: Callable[[], object], what: str = "the expected state") -> None:
    """Lets Qt work until a condition holds; fails after TIMEOUT seconds."""
    deadline = time.monotonic() + TIMEOUT
    while not condition():
        assert time.monotonic() < deadline, f"timed out waiting for {what}"
        QTest.qWait(10)


def find(root: QQuickWindow | QQuickItem, name: str) -> QQuickItem:
    """The item with this objectName among what a window or an item shows, open pop-ups included."""
    stack = [root.contentItem() if isinstance(root, QQuickWindow) else root]
    while stack:
        item = stack.pop()
        if item.objectName() == name:
            return item
        stack.extend(item.childItems())
    raise AssertionError(f"no item named {name!r}")


def page(window: QQuickWindow, key: str) -> QQuickItem:
    """A page of the app by its key (`home`, `appearance`), whether it is on screen or not."""
    return find(window, f"page-{key}")


def settle(window: QQuickWindow) -> None:
    """Waits until the window has drawn itself again: Qt gives every item its place when it draws a frame.

    To call before reading where an item is, after a change that moves things (another page, a setting).
    """
    for _ in range(2):  # a layout that changes in a frame may ask for another one
        frames: list[bool] = []
        connection = window.frameSwapped.connect(lambda: frames.append(True))
        window.update()
        wait_until(lambda: frames, "the window to draw a frame")
        window.frameSwapped.disconnect(connection)


def click(window: QQuickWindow, item: QQuickItem, across: float = 0.5) -> None:
    """A click of the left button on an item: in its middle, or `across` its width (0 its left edge, 1 its right)."""
    settle(window)
    spot = item.mapToScene(QPointF(item.width() * across, item.height() / 2)).toPoint()
    QTest.mouseClick(window, Qt.MouseButton.LeftButton, Qt.KeyboardModifier.NoModifier, spot)


def press(window: QQuickWindow, key: Qt.Key, modifiers: Qt.KeyboardModifier = Qt.KeyboardModifier.NoModifier) -> None:
    """A key pressed and released, sent to whatever has the focus."""
    QTest.keyClick(window, key, modifiers)


def type_text(window: QQuickWindow, text: str) -> None:
    """Text typed one key at a time."""
    for character in text:
        QTest.keyClick(window, character)


def read(item: QQuickItem, expression: str) -> object:
    """What a QML expression gives where an item stands: `read(button, "palette.buttonText")`."""
    return QQmlExpression(qmlContext(item), item, expression).evaluate()[0]


def focus(item: QQuickItem) -> None:
    """Gives an item the keyboard focus, as Tab would."""
    item.forceActiveFocus(Qt.FocusReason.TabFocusReason)
    wait_until(item.hasActiveFocus, f"the focus on {item.objectName()!r}")
