"""What the QML components ask of Python: the style of Qt Quick's controls, the QML folder, the theme and the texts.

The components read two objects: `theme` (the colours, `theme.Theme`) and `tr` (the texts by key, a map that
`i18n.text_map` makes). An app that shows them calls `use_style()` before its QML engine loads anything, then
`expose(engine, theme, texts)`, and makes its window a `ThemedWindow` (`qml/components`), which dresses Qt Quick's
controls with the theme. Nothing here reads the app's settings.
"""

from __future__ import annotations

from pathlib import Path

from PySide6.QtCore import QObject
from PySide6.QtQml import QQmlEngine
from PySide6.QtQuickControls2 import QQuickStyle

QML_DIR = Path(__file__).parent / "qml"
"""The QML files, the icons beside them: Qt reads them from the package's folder."""

STYLE = "AppStyle"
"""The style of Qt Quick's controls: `qml/AppStyle`, the few controls the app draws its own way."""

FALLBACK_STYLE = "Fusion"
"""The style of every other control. Fusion draws from the palette alone, the same on every system."""


def use_style() -> None:
    """Gives Qt Quick's controls the app's style, whatever the desktop asks for (some set QT_QUICK_CONTROLS_STYLE to
    a style of their own, which this Qt does not have). To call before the first QML is loaded."""
    QQuickStyle.setStyle(STYLE)
    QQuickStyle.setFallbackStyle(FALLBACK_STYLE)


def expose(engine: QQmlEngine, theme: QObject, texts: QObject) -> None:
    """Gives an engine what the components read: the QML folder, where it finds the AppStyle module, `theme` and
    `tr`. The engine should outlive neither object: make them its children."""
    engine.addImportPath(str(QML_DIR))
    context = engine.rootContext()
    context.setContextProperty("theme", theme)
    context.setContextProperty("tr", texts)
