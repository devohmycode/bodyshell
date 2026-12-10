# pyside base

What every pyside component stands on: the palettes and the theme (theme.py, palette/), the translation code and its catalogues (i18n.py, locales/), the style of Qt Quick's controls and what the QML is given (ui.py, the AppStyle module's qmldir), and the window that dresses the controls (ThemedWindow.qml). It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/base.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

## What it brings

- `src/{snake}/ui.py`
- `src/{snake}/theme.py`
- `src/{snake}/palette/light.json`
- `src/{snake}/palette/dark.json`
- `src/{snake}/i18n.py`
- `src/{snake}/qml/AppStyle/qmldir`
- `src/{snake}/qml/components/ThemedWindow.qml`
- 0 texts in `src/{snake}/locales/en.toml`
- 0 texts in `src/{snake}/locales/fr.toml`
