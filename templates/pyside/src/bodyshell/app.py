"""The application: Qt's set-up, the QML engine and the window.

`run()` is the whole app. `launch()` opens one window on a settings file, which is what the tests do.
"""

from __future__ import annotations

import signal
import sys
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

from PySide6.QtCore import QCoreApplication, QEvent, QUrl
from PySide6.QtGui import QGuiApplication, QIcon
from PySide6.QtQml import QQmlApplicationEngine
from PySide6.QtQuick import QQuickWindow
from PySide6.QtQuickControls2 import QQuickStyle

from . import APP_ID, APP_NAME, APP_SLUG
from .i18n import QtTexts
from .shell import QML_DIR, Shell

STYLE = "AppStyle"
"""The style of Qt Quick's controls: `qml/AppStyle`, the few controls the app draws its own way."""

FALLBACK_STYLE = "Fusion"
"""The style of every other control. Fusion draws from the palette alone, the same on every system."""


def icon() -> QIcon:
    """The app's icon: every size of `app.ico` on Windows, the picture elsewhere."""
    return QIcon(str(QML_DIR / "icons" / ("app.ico" if sys.platform == "win32" else "app.png")))


def application(argv: Sequence[str] = ()) -> QGuiApplication:
    """The Qt application of this process, made on the first call: its name, its icon, the style of the controls."""
    existing = QGuiApplication.instance()
    if existing is not None:
        return existing
    if sys.platform == "win32":
        import ctypes

        # Without its own identifier, Windows files the window under Python: Python's icon on the taskbar.
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(APP_ID)
    app = QGuiApplication(list(argv) or [APP_SLUG])
    app.setApplicationName(APP_SLUG)
    app.setApplicationDisplayName(APP_NAME)
    app.setDesktopFileName(APP_ID)
    app.setWindowIcon(icon())
    # Set here, the style does not depend on the desktop: some set QT_QUICK_CONTROLS_STYLE to a style of their own,
    # which the Qt of this app does not have.
    QQuickStyle.setStyle(STYLE)
    QQuickStyle.setFallbackStyle(FALLBACK_STYLE)
    return app


@dataclass
class Running:
    """A window on screen and what is behind it."""

    engine: QQmlApplicationEngine
    shell: Shell
    window: QQuickWindow
    qt_texts: QtTexts
    closed: bool = False

    def close(self) -> None:
        """Closes the window and deletes the engine: the QML goes first, then what it read from Python."""
        if self.closed:
            return
        self.closed = True
        self.window.close()
        self.qt_texts.use("en")
        self.engine.deleteLater()
        QCoreApplication.sendPostedEvents(None, QEvent.Type.DeferredDelete)


def launch(path: Path | None = None) -> Running:
    """Opens the window on a settings file (the user's own when none is given)."""
    application()
    engine = QQmlApplicationEngine()
    engine.addImportPath(str(QML_DIR))  # where the QML finds the AppStyle module
    # Children of the engine: it deletes them after the QML that reads them.
    shell = Shell(path, engine)
    qt_texts = QtTexts()

    def follow_language() -> None:
        qt_texts.use(shell.languageCode)
        engine.retranslate()

    shell.languageChanged.connect(follow_language)
    follow_language()

    context = engine.rootContext()
    context.setContextProperty("shell", shell)
    context.setContextProperty("theme", shell.theme)
    context.setContextProperty("tr", shell.texts)
    engine.load(QUrl.fromLocalFile(str(QML_DIR / "Main.qml")))
    roots = engine.rootObjects()
    if not roots:
        raise RuntimeError("Main.qml could not be loaded; Qt printed why above")
    return Running(engine, shell, roots[0], qt_texts)


def run(argv: Sequence[str] = ()) -> int:
    """The whole app: opens the window and runs until it is closed."""
    # Ctrl+C in the terminal stops the app at once; Qt's event loop would otherwise keep the signal waiting.
    signal.signal(signal.SIGINT, signal.SIG_DFL)
    app = application(argv)
    running = launch()
    code = app.exec()
    running.close()
    return code
