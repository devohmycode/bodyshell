# Bodyshell

A desktop app in Python on [Qt Quick](https://doc.qt.io/qt-6/qtquick-index.html) and
[PySide6](https://doc.qt.io/qtforpython-6/), its interface written in QML: a window under the system's title bar, a
navigation pane that folds to its icons, Qt Quick's own controls dressed by a light and a dark palette, an accent
colour, settings kept in `settings.toml`, English and French. Started from the `pyside` template of
[create-bodyshell](https://github.com/devohmycode/bodyshell).

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack pyside --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | window, navigation pane, Home, Appearance and About pages, light and dark palettes, accent colour, confirm dialog, settings, English and French (always there) |
| `gallery` | the Components page, which shows the 24 base components of a windowed app in the theme, the QML components the shell does not use (list, table, toast, alert…), and their tests |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

A single component of the gallery comes the same way, with its files only (see [Components](#components)):

```bash
npx create-bodyshell add table
```

## Getting started

It needs [uv](https://docs.astral.sh/uv/) 0.13 or newer, which fetches Python 3.12 or newer when the machine has none
(`winget install astral-sh.uv`, `brew install uv`, or `curl -LsSf https://astral.sh/uv/install.sh | sh`).

```bash
uv sync                  # creates .venv and installs the versions of uv.lock (Qt for Python: 80 to 120 MB to fetch)
uv run bodyshell         # opens the window (python -m bodyshell does the same)
uv run pytest            # the tests, without a screen: window, pages, keys, settings, theme, translations
```

There is nothing to compile: Python and the QML are read as they are, so stop the app and run it again after a
change. Qt prints what is wrong with a QML file in the terminal, with the file and the line.

Qt for Python has wheels for Windows (x64, ARM64), macOS 14 and later, and Linux (x86-64 with glibc 2.34, ARM64 with
glibc 2.39). The template was built and run on Windows 11 with Python 3.12 and 3.14, and its tests pass without a
screen on Ubuntu 24.04 and on macOS; its window on Linux and on macOS is still to be tried. On Linux, Qt loads
libraries of the system (libEGL, libGL, libxkbcommon, fontconfig, D-Bus), and an X11 session needs `libxcb-cursor0`
too.

Environment variables that help while developing:

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps `settings.toml` in this folder (the tests use it, to leave yours alone) |
| `QT_QPA_PLATFORM=offscreen` | Runs without a screen; the tests set it, and any other value shows them on screen |
| `QT_QUICK_BACKEND=software` | Draws without the graphics card |
| `QML_DISABLE_DISK_CACHE=1` | Keeps Qt from writing the QML it compiled into the app's cache folder (the tests set it) |

## What the template holds

| Part | Where |
|---|---|
| Name, identifier, settings folder and environment variable of the app | `src/bodyshell/__init__.py` |
| The command (`uv run bodyshell`) | `src/bodyshell/__main__.py`, `[project.scripts]` in `pyproject.toml` |
| Qt's set-up, the QML engine, the window's opening and closing | `src/bodyshell/app.py` |
| What the QML components ask of Python: the style of the controls, the QML folder, `theme` and `tr` | `src/bodyshell/ui.py` |
| What the QML reads and changes (`shell`): name, pages, settings | `src/bodyshell/shell.py` |
| Pages and their order | `src/bodyshell/pages.py` |
| The window: the pane, the page on screen | `src/bodyshell/qml/Main.qml` |
| The window that dresses the controls with the theme | `src/bodyshell/qml/components/ThemedWindow.qml` |
| Pages: Home, Appearance, About | `src/bodyshell/qml/pages/` |
| Navigation pane, scrolling page, card, setting row, confirm dialog, accent and danger buttons, colour swatch; with the gallery, the components the shell does not use | `src/bodyshell/qml/components/` |
| The app's own version of a Qt Quick control (button, check box, combo box, progress bar, slider, switch, tab) | `src/bodyshell/qml/AppStyle/` |
| Icons of the app and of the pages | `src/bodyshell/qml/icons/` |
| Colours of each mode | `src/bodyshell/palette/light.json`, `dark.json` |
| Theme: mode, accent colour, contrast | `src/bodyshell/theme.py` |
| Settings and their file (`settings.toml`) | `src/bodyshell/settings.py` |
| English and French | `src/bodyshell/i18n.py`, `src/bodyshell/locales/en.toml`, `fr.toml` |
| Tests | `tests/` (pytest; they drive the window with Qt's test events) |

<!-- @bodyshell:if gallery -->
The component gallery is `src/bodyshell/qml/pages/ComponentsPage.qml`, its tests are in `tests/test_gallery.py`
(marked `gallery`: `uv run pytest -m "not gallery"` leaves them out).
<!-- @bodyshell:end -->

The window keeps the system's title bar: its buttons, its menu and the edges that resize the window are the
system's. Qt is told which mode the app is in, so that the bar turns dark or light with the theme where the system
lets an app choose.

Python gives the QML three objects, which every QML file reads by name:

| Name | What it is | Where |
|---|---|---|
| `shell` | The app's name and version, the pages, the page on screen, the settings | `Shell` in `shell.py` |
| `theme` | The colours on screen (`theme.background`, `theme.accent`) and `theme.dark` | `Theme` in `theme.py` |
| `tr` | Every text of the current language, by key (`tr["home.title"]`) | filled by `Shell` from `i18n.py` |

`expose` in `ui.py` gives the engine `theme` and `tr`, which the components read; `launch` in `app.py` adds `shell`,
which only the shell's own QML reads.

## Stack

| Part | Version | Role |
|---|---|---|
| Python | 3.12 or newer | Language (`tomllib` reads the settings and the catalogues) |
| PySide6-Essentials | 6.12 (6.12.1 in `uv.lock`) | Qt for Python: Qt Core, GUI, QML, Quick, Quick Controls, SVG |
| Qt | 6.12, inside PySide6 | Qt Quick draws the interface, Qt Quick Controls gives the controls, its Fusion style their shape |
| uv, uv_build | 0.13 | Project, lock file and build backend |
| pytest | 9.2 | Tests (warnings are errors, and a warning of the QML fails its test) |

The template depends on `pyside6-essentials`, not on the whole `pyside6`, which adds 40 to 90 MB of modules the app
does not use (Charts, Multimedia, WebEngine, 3D). `uv add pyside6-addons` brings them when you need one.

## Theme

`docs/tokens.md` lists the colours of the palette with their light and dark values and the texts that must stay
readable on them; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a
change. The colours are in `src/bodyshell/palette/light.json` and `dark.json`, under the same names:

| Colour | In the QML | Light | Dark | Role |
|---|---|---|---|---|
| `background` | `theme.background` | `#f4f5f7` | `#1c1f25` | The window's background |
| `surface` | `theme.surface` | `#ffffff` | `#252930` | Cards, fields, lists |
| `pane` | `theme.pane` | `#eaecf0` | `#17191e` | The navigation pane |
| `control` | `theme.control` | `#ffffff` | `#2f343c` | Buttons at rest |
| `text` | `theme.text` | `#1f2329` | `#d5d7db` | Text |
| `text-muted` | `theme.textMuted` | `#5b636e` | `#9aa1ab` | Hints and secondary text |
| `accent` | `theme.accent` | `#2f6a85` | `#79b4cf` | The current page, focus, selection, links |
| `accent-text` | `theme.accentText` | `#ffffff` | `#111417` | Text on the accent |
| `success` | `theme.success` | `#1d7350` | `#5fc49a` | Done, valid |
| `warning` | `theme.warning` | `#8a5a00` | `#e2b552` | Needs a look |
| `danger` | `theme.danger` | `#b02e26` | `#ee8077` | Errors, deleting |
| `border` | `theme.border` | `#c9cdd4` | `#3b4049` | Borders of cards, the line beside the pane |

- **The controls** are Qt Quick's own. They take their colours from the window's palette, which `dress()` in
  `ThemedWindow.qml`, the window of `Main.qml`, fills from the theme: `window` is `background`, `base` is `surface`, `button` is `control`, `highlight`
  is `accent`, `highlightedText` is `accent-text`, and the texts of a control that is switched off are paler. Every
  page and every pop-up inherits it, so a control needs no colour of its own.
- **The style** of the controls is Fusion, which draws every control from the palette alone and looks the same on
  every system. `src/bodyshell/qml/AppStyle/` holds the controls the app draws its own way: `Button.qml` gives
  Fusion's button room around its text and lets Enter press it. A file added there, and listed in its `qmldir`,
  replaces the Fusion control of the same name everywhere. `STYLE` and `FALLBACK_STYLE` in `ui.py` name them, and
  the app sets them itself, whatever the desktop asks for. To try another style of Qt Quick Controls (`Basic`,
  `Material`, `Universal`, `FluentWinUI3`), name it in `STYLE`; only Fusion takes all its colours from the palette.
- **Light, dark or system**: "System" follows the device, and changes with it while the app runs.
- **The accent colour** is the palette's own, or the one chosen on the Appearance page. A chosen colour is darkened
  (in light) or lightened (in dark) until it reads at 4.5:1 on the background, the surface and the pane, and the text
  it carries is white or near-black, whichever reads better (`colours_of` in `theme.py`).
- **In your own QML**, use the `theme` colours (`color: theme.textMuted`), never a written colour, and they follow
  the mode and the accent. `theme.textDisabled`, `theme.shade` and `theme.dangerText` (the text of a destructive
  button) are worked out from the others. `theme.reducedMotion` says whether the system asked for less motion
  (Windows' "Animation effects" switched off; false on other systems): the spinner then fades instead of turning.
- **A dialog or a menu** declared in a page follows the theme, because `Main.qml` makes the pages as children of
  the window. Declared inside the delegate of a `Repeater` or of a list, it would keep the colours it was made with:
  declare it in the page, outside the delegate.

To change a colour, edit both palette files, then run the tests and `verify`. The font is the system's, at 14 px
(`font.pixelSize` in `Main.qml`).

## Appearance settings

All of them are on the **Appearance** page, apply at once and are saved in `settings.toml`, in the app's own folder:
`%APPDATA%\bodyshell` on Windows, `$XDG_CONFIG_HOME/bodyshell` or `~/.config/bodyshell` on Linux,
`~/Library/Application Support/bodyshell` on macOS. Two apps made from the template have their own folder, and
`BODYSHELL_CONFIG_DIR` points the app at another one.

| Setting | Key | Values | Default |
|---|---|---|---|
| Theme | `theme` | `system`, `light`, `dark` | `system` |
| Accent colour | `accent_color` | empty (the palette's own) or `#rrggbb`; 8 suggested colours and a field for a code | empty |
| Language | `language` | `system`, `en`, `fr` | `system` |
| Navigation pane folded | `nav_folded` | `true`, `false` (the button at the top of the pane, Ctrl+B) | `false` |
| Compact page spacing | `compact` | `true`, `false` | `false` |
| Skip page and pane transitions | `reduce_motion` | `true`, `false` | `false` |

Good to know:

- A missing or unreadable file gives the defaults, and a value the app does not know gives the default of that
  setting. The file is written beside itself, then moved over, so that a crash never leaves half a file.
- "Restore the defaults" asks first, then resets the theme, accent colour, spacing and transitions. It keeps the
  language and the fold of the navigation pane.
- When the file cannot be written, the Appearance page says why, and the settings hold until the app closes.
- The size and the place of the window are not kept.
- Besides its settings, the app leaves one thing on the machine: Qt keeps what it compiled (the QML, the shaders) in
  the app's cache folder, to start faster (`%LOCALAPPDATA%\bodyshell\cache` on Windows, `~/.cache/bodyshell` on
  Linux, `~/Library/Caches/bodyshell` on macOS). It can be deleted at any time.

## Keyboard

| Key | Action |
| --- | --- |
| Tab, Shift+Tab | move the focus: the rows of the pane, then the controls of the page, which scrolls to show them |
| ↑ ↓ | move between the rows of the pane, in a list or a table, between the items of a combo box or a menu, between radio buttons |
| ← → | move between tabs, radio buttons and colours, move a slider |
| Page Up, Page Down, Home, End | move a slider by a tenth of its range or to its ends; move further in a list or a table |
| Space | press the button, tick the box, flip the switch, choose the radio button, open the combo box or the menu |
| Enter | open the page of a row, press a button, open a combo box (Alt+↓ too) or pick its item, open a row of a list |
| Ctrl+B | fold or unfold the navigation pane |
| Ctrl+K | search the pages, move with the arrows and open with Enter, or dismiss with Escape |
| Esc | cancel the dialog, close an open list or menu, hide a tooltip |

Qt Quick's buttons take Space only; the app's `Button` (`qml/AppStyle/Button.qml`) and the rows of the pane take
Enter too. A dialog keeps Tab inside itself and gives the focus back when it closes. A row of tabs and a group of
radio buttons are one tab stop each.

## Translations

The interface is in English and in French. The language follows the device by default ("System": the first language
the system asks for that the app speaks, English otherwise); it is chosen in **Appearance > Language**, and the texts
change at once, without restarting.

Every text is a key of `src/bodyshell/locales/en.toml` and `fr.toml`. The QML reads it from the `tr` map:
`text: tr["home.title"]` shows `[home] title`, and follows the language by itself. A text that holds a value marks
its place with `%1`: `tr["about.version"].arg(shell.version)`. No text is written in the QML.

To add a text, add its key to both files and read it with `tr["section.key"]`. The tests keep them in step: both
files have the same keys and the same `%1` marks, every key the QML asks for exists, every key is used, and the QML
holds no text of its own (a string there is a key of `tr`, or a value for the code written in lower case, such as
`"dark"` or `"nav-home"`). To add a language, see the head of `src/bodyshell/i18n.py`.

Qt's own texts follow the app's language where Qt ships them in it: the buttons of a standard dialog do. The menu
of a text field (right click: Cut, Copy, Paste) has no French in Qt 6.12 and stays in English.

## Components

The app's own pieces are QML files of `src/bodyshell/qml/components/`:

| Component | What it is |
|---|---|
| `ScrollPage` | A page: title, a line under it, content in a column that scrolls and follows the focus |
| `Card` | A surface with a border, an optional title, its content, then optional actions (`actions: [Button { … }]`) |
| `SettingRow` | A setting: name and hint on the left, its control on the right (below, in a narrow window) |
| `NavigationPane`, `NavItem` | The pane and its rows |
| `ConfirmDialog` | A question with two answers; opens on the answer that changes nothing, the other in the danger colour |
| `AccentButton`, `DangerButton` | A button in the accent colour, for the main action; one in the danger colour, for an action that destroys |
| `ThemedWindow` | The window, which dresses Qt Quick's controls with the theme |
| `Swatch` | A colour to choose |

`qml/AppStyle/` gives each base component that is a Qt Quick control a file of its own (`CheckBox` and `ProgressBar`
are Fusion's as they are) and some of them what the keyboard asks of them: Enter presses a `Button`; Enter and
Alt+↓ open a `ComboBox`; Page Up, Page Down, Home and End move a `Slider`; a `Switch` tells assistive technology
"On" or "Off"; a row of `TabButton`s is one tab stop.

<!-- @bodyshell:if gallery -->
The **Components** page shows the 24 base components every windowed bodyshell template has, under the same names,
grouped as in bodyshell's `docs/gui-components.md`. Each card is marked `@bodyshell-example <name>`: create-bodyshell
takes it as that component's example. Qt Quick's own control is used where it has one; the template's QML component
where it has none. The QML components below are part of the gallery module: a project made without it gets one with
`npx create-bodyshell add <name>`, which copies its files only.

| Name | What shows it | Keys |
|---|---|---|
| `button` | `Button` (secondary, quiet with `flat`, with an icon, an icon alone, switched off), `AccentButton`, `DangerButton` | Space, Enter |
| `text-field` | `TextField` in a `FormField`: label, placeholder, hint, error | a click on the label focuses the field |
| `textarea` | `GrowingTextArea` (a `TextArea` that grows up to a number of lines, then scrolls) in a `FormField` | Tab leaves it |
| `checkbox` | `CheckBox`: on, off, mixed (`tristate`) | Space |
| `switch` | `Switch` | Space |
| `radio-group` | `RadioGroup`: `RadioButton`s with one tab stop | ↑ ↓ ← → move and choose |
| `select` | `ComboBox` | Space, Enter, Alt+↓ open; ↑ ↓ and letters move; Esc closes without a change |
| `slider` | `Slider` (and a `SpinBox`) | ← → a step, Page Up and Page Down a tenth, Home, End |
| `tabs` | `TabBar` and `TabButton`s | ← → |
| `list` | `ListBox`: a `ListView`, one or several rows selected | ↑ ↓ Page Up, Page Down, Home, End, letters; Enter or a double click opens; Ctrl and Shift with a click add rows |
| `table` | `DataTable`: a `TableView` under a `HorizontalHeaderView` | a click, Enter or Space on a header sorts; ↑ ↓ and a click select a row |
| `dialog` | `ModalDialog`: a `Dialog` with a title, content and actions | Tab stays inside, Esc closes |
| `confirm-dialog` | `ConfirmDialog` | Tab between the answers, Space or Enter, Esc cancels |
| `dropdown-menu` | `DropdownMenu`: a `Button` that opens a `Menu` of `Action`s | Space or Enter opens; ↑ ↓; Enter chooses; Esc closes |
| `tooltip` | `Tooltip`: a `ToolTip` shown on hover and on keyboard focus | Esc hides it |
| `progress-bar` | `ProgressBar`, with a value or `indeterminate` | |
| `spinner` | `Spinner`: a `BusyIndicator` with a label; it fades instead of turning where the system asks for less motion | |
| `toast` | `ToastHost` and its `Toast`s: info, success, warning, error, an optional action; they never take the focus | |
| `alert` | `Alert`: info, success, warning or error, a title, a text, an optional action | |
| `badge` | `Badge`: neutral, accent, success, warning, danger | |
| `empty-state` | `EmptyState`: an icon, a title, a text, an optional action | |
| `card` | `Card` with its actions | |
| `separator` | `Separator`: a `ToolSeparator`, horizontal or vertical | |
| `collapsible` | `Collapsible`: a header that shows or hides what is under it | a click, Enter or Space |

These components take every text as a property (`title`, `text`, `actionText`): they read no key of `tr` themselves,
so that one added alone needs no text of the gallery. `DataTable` takes a `TableModel` of `Qt.labs.qmlmodels`, its
columns' titles and their shares of the width. Its header takes its columns from the table (`syncView`): given a list
of its own, a `HorizontalHeaderView` makes rows of it, not columns.
<!-- @bodyshell:end -->

## Adding a page

1. Create `src/bodyshell/qml/pages/MyPage.qml`: a `ScrollPage` with its `title` and its content, in `Card`s.
2. Give it an icon in `src/bodyshell/qml/icons/`: an SVG drawn in one colour, which Qt tints with the theme.
3. Add its line to `PAGES` in `src/bodyshell/pages.py`, where it should appear in the pane:
   `Page("my-page", "page.my_page", "my-page.svg", "MyPage.qml")`.
4. Add `my_page` under `[page]` in both `locales/en.toml` and `locales/fr.toml`, and the page's own texts.

`shell.page = "my-page"` opens it from a button. For a saved setting, add a field to `Settings`
(`src/bodyshell/settings.py`: its default, its line in `dumps`, its check in `load`) and a property to `Shell`
(`src/bodyshell/shell.py`) whose setter calls `_change`; the QML then reads and sets `shell.mySetting`. To call
Python from the QML, add a `@Slot` to `Shell`, or give the QML another object in `launch` (`app.py`).

## Renaming the app

| What | Where |
|---|---|
| Name of the distribution and of the command | `pyproject.toml`: `name`, `[project.scripts]`, `module-name` |
| Name of the package (its folder) | `src/bodyshell/`, and the imports in `tests/` |
| Name shown, identifier, settings folder | `src/bodyshell/__init__.py`: `APP_NAME`, `APP_ID`, `APP_SLUG` |
| Environment variable | `src/bodyshell/__init__.py`: `CONFIG_DIR_VARIABLE` |
| Icon | `src/bodyshell/qml/icons/app.ico` (the window and the taskbar on Windows, 16 to 256 px) and `app.png` (elsewhere, the pane and the About page, 512 px) |
| Lock file | `uv lock` after renaming the distribution |
| Version | `pyproject.toml`: `version` (shown on the About page) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places. create-bodyshell already made
these changes for the name given when the project was created: the distribution, the command, the package, the
settings folder, the variable, the name shown and the identifier (`--id`, else `com.example.<name>`). The icon is
still the template's "B": replace the two files.

## Where this template stops

- The title bar is the system's, and the window is plain: no Mica, Acrylic or frosted veil.
- `uv run bodyshell` starts the app from a terminal, which shows what Qt prints. To hand the app to people, build it
  into a folder with a tool made for it (`pyside6-deploy`, PyInstaller, Nuitka; none was tried with this template),
  and read `THIRD_PARTY_NOTICES.md` first: shipping Qt comes with duties.

## Third-party licences

The template is under the MIT licence (`LICENSE`), and its icons are its own. Qt for Python (PySide6, Shiboken6 and
the Qt libraries they carry) is used under the GNU Lesser General Public License, version 3: nothing is asked while
you only run the app from its sources, and an app that ships Qt has duties, which `THIRD_PARTY_NOTICES.md` lists.
`LICENSE-LGPL-3.0.txt` and `LICENSE-GPL-3.0.txt` are the two texts to ship with it.
