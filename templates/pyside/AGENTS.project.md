# Bodyshell

Notes for coding agents working on this app. It was started from the `pyside` template of create-bodyshell: a
desktop app in Python on Qt Quick (QML) and PySide6. [README.md](README.md) says everything at length; this file is
the short version.

## Commands

```bash
uv sync                        # once: creates .venv with Python 3.12+ and the dependencies of uv.lock
uv run bodyshell               # opens the window; Qt prints the errors of the QML in the terminal
uv run pytest                  # the tests, without a screen: window, keys, settings, theme, translations
npx create-bodyshell verify    # after every change: the tests, then the colour contrast of tokens.json
```

`verify` runs the checks that `bodyshell.json` lists (`uv run pytest`), then checks that every text stays readable on
what it stands on. A change is done when it passes; `--json` gives its result to a program.

Nothing is compiled: run the app again to see a change. The tests need no screen (they set
`QT_QPA_PLATFORM=offscreen` unless it is set) and fail on any warning that Python or the QML gives.

## Where things are

- Name, identifier, settings folder, environment variable: `src/bodyshell/__init__.py`.
- Qt's set-up, the QML engine, the window (`launch`, `run`): `src/bodyshell/app.py`.
- What the QML components need from Python (the style, the QML folder, `theme` and `tr`, no setting):
  `src/bodyshell/ui.py`.
- `shell`, the object the QML reads and sets (name, pages, settings): `src/bodyshell/shell.py`.
- Pages and their order: `src/bodyshell/pages.py`; their QML: `src/bodyshell/qml/pages/`.
- The window: `src/bodyshell/qml/Main.qml`, a `ThemedWindow` (`qml/components/ThemedWindow.qml`), whose palette
  dresses the controls.
- The app's QML components (`ScrollPage`, `Card`, `SettingRow`, `ConfirmDialog`, `AccentButton`, `DangerButton`,
  `Swatch`, the navigation pane): `src/bodyshell/qml/components/`.
- Controls redrawn for the whole app, over Qt's Fusion style: `src/bodyshell/qml/AppStyle/` (listed in its `qmldir`,
  each line in a block marked for its component).
- Colours: `src/bodyshell/palette/light.json` and `dark.json`; `src/bodyshell/theme.py` gives them to the QML as
  `theme`. `docs/tokens.md` and `tokens.json` list them with the pairs that must stay readable.
- Every text, in English and French: `src/bodyshell/locales/en.toml` and `fr.toml`, read in the QML as `tr["key"]`
  (`src/bodyshell/i18n.py`).
- Settings and `settings.toml`: `src/bodyshell/settings.py`.
- Tests: `tests/`; their helpers (`open_app`, `find`, `click`, `press`, `focus`, `wait_until`, `settle`) are in
  `tests/conftest.py`.
<!-- @bodyshell:if gallery -->
- The Components page, which shows the 24 base components of a windowed app, each in a card marked
  `@bodyshell-example <name>`: `src/bodyshell/qml/pages/ComponentsPage.qml`. The QML components only the gallery
  uses (`FormField`, `ListBox`, `DataTable`, `ToastHost`, `Alert`…) are in `src/bodyshell/qml/components/` too.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows is a key of both `locales/en.toml` and `locales/fr.toml`, read as `tr["key"]`;
   never a text written in the QML. A value goes in with `%1` and `.arg(value)`. `uv run pytest` fails when a key is
   missing, unknown or unused, and when the QML holds a text of its own.
2. A string written in the QML is a value for the code, in lower case without a space: `"dark"`, `"nav-home"`,
   `"../icons/home.svg"`.
3. Colours come from `theme` (`theme.background`, `theme.surface`, `theme.pane`, `theme.text`, `theme.textMuted`,
   `theme.accent`, `theme.accentText`, `theme.success`, `theme.warning`, `theme.danger`, `theme.border`), never a
   written colour. Qt Quick's controls need none: they take the window's palette. A new text on a background must
   stay readable: `verify` fails below 3:1 for the pairs of `docs/tokens.md`.
4. State and settings live in Python (`Shell`): the QML reads them through properties and changes them through
   setters and `@Slot`s. A setting goes through `Shell._change`, which applies and saves it.
5. A control works with the keyboard as with the mouse: a custom one takes `focusPolicy: Qt.StrongFocus` and its
   keys, and a test presses them.
6. A `Dialog` or a `Menu` is declared in its page, never inside the delegate of a `Repeater` or of a list, where it
   would miss the changes of theme.
7. In tests, wait for a state with `wait_until`, never for a time, and call `settle(window)` before reading where an
   item is.
8. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
9. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Translations](README.md#translations).
- A component: [Components](README.md#components).
- The app's name and icon: [Renaming the app](README.md#renaming-the-app).
- Shipping the app, and what Qt's licence asks then: `THIRD_PARTY_NOTICES.md`.
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), and a
  single base component with `npx create-bodyshell add <component>` (for example `table`); both merge the template's
  code with `git apply --3way`: commit your work first.
