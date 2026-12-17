# Bodyshell, a Rust egui template

A desktop application template ready to use, in Rust with [egui](https://github.com/emilk/egui) and its framework
eframe: a window without the system's frame and with its own title bar, a navigation pane that folds, Home,
Appearance and About pages, a light and dark palette with an accent colour that egui's widgets wear, appearance
settings kept between runs, and English and French.

egui is an immediate-mode interface: the whole window is plain Rust code that runs again at each frame, so there is
no tree of widgets to keep in step with the app's state. The tests drive that code without a window.

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack egui --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` (the default) |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | window without frame and its own title bar, foldable navigation pane, Home, Appearance and About pages, the light and dark palette with its accent, the template's own widgets, settings in `settings.toml`, English and French (always there) |
| `gallery` | the Components page, which shows the 24 base components of a windowed app in the look of the app, each one live |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

Right-click a navigation row to choose a page. Ctrl+K (Command+K on macOS) opens the same destinations with a search field. Use the arrows and Enter to open a match, or Escape to cancel.

It needs Rust stable 1.95 or newer (eframe 0.38 requires it; `rustup update stable` brings it) and, on Windows, the
Visual Studio C++ build tools (`winget install Microsoft.VisualStudio.2022.BuildTools`, "Desktop development with
C++" workload).

```powershell
cargo run                 # runs the application (debug)
cargo run --release       # optimised build, without a console
cargo test                # palette, settings, translations, and the interface driven without a window
cargo build --release     # makes target\release\bodyshell.exe, which runs on its own
```

The first build downloads and compiles egui, eframe and wgpu (a minute or two); the next ones take seconds. There is
no live reload: stop and run `cargo run` again after a change.

The template was built, tested and run on Windows 11: the window opens, its own buttons minimize, maximize and close
it, and a changed setting is found at the next launch. Its look was judged on pictures drawn off screen by the same
renderer, not on the window itself, and moving or resizing the window with the mouse was tested through the test
harness only (the requests the app sends to the window): check both by hand on your screen. eframe also runs on Linux
and macOS. CI builds the template and runs its tests on macOS too, without a window; Linux was not tried: there it
needs the packages eframe's README lists (`libxcb-render0-dev`, `libxcb-shape0-dev`, `libxcb-xfixes0-dev`,
`libxkbcommon-dev`, `libssl-dev`) and a Vulkan or OpenGL driver. On macOS the window keeps the system's own buttons, at
the left of the title bar.

Environment variables that help while developing:

| Variable | Effect |
| --- | --- |
| `BODYSHELL_CONFIG_DIR` | Keeps the settings in this folder (to try things without touching yours) |
| `RUST_LOG=debug` | A detailed log in the console (`warn` by default) |

## What the template holds

| Part | Where |
| --- | --- |
| Entry point, window options, name and icon of the application | `src/main.rs` |
| The shell: title bar, navigation pane (240 px or 52 px), the page's sheet, the window's edges; the settings applied and saved | `src/app.rs` |
| Home page | `src/pages/home.rs` |
| Appearance page (settings applied live) | `src/pages/appearance.rs` |
| About page | `src/pages/about.rs` |
| Light and dark palette, the accent's shades, sizes, egui's style | `src/theme.rs` |
| The template's own widgets, one file each, declared in `src/widgets.rs` | `src/widgets/` |
| The icons of the shell, drawn with lines | `src/icons.rs` |
| Settings and their file (`settings.toml`) | `src/settings.rs` |
| English and French | `src/i18n.rs`, `locales/fr.toml` |
| Icon and name in the Windows executable | `build.rs`, `bodyshell.rc`, `assets/bodyshell.ico` |
| Static link of the C runtime on Windows | `.cargo/config.toml` |
| How `cargo fmt` lays the code out | `rustfmt.toml` |

<!-- @bodyshell:if gallery -->
The component gallery is in `src/pages/gallery.rs`.

<!-- @bodyshell:end -->
The window has no frame from the system (`with_decorations(false)`): the app draws the title bar. The bar moves the
window, a double click on it maximizes the window or restores it, and its three buttons minimize, maximize and close.
Within 4 px of an edge the pointer becomes an arrow and a press resizes the window (`resize_edges` in `src/app.rs`).
On Windows, egui asks the system to keep the window's shadow, and Windows 11 rounds the corners of such a window
(neither was checked by eye).

## Stack

| Part | Version | Role |
| --- | --- | --- |
| Rust | edition 2024, 1.95 or newer | Language |
| eframe | 0.38.0, pinned (`=0.38.0`), default features | egui 0.38 and its framework: window and events (winit 0.30), rendering (wgpu), AccessKit, clipboard, links |
| egui_extras | 0.38.0, pinned, no default feature | egui's companion crate: `TableBuilder`, which draws the table |
| egui_kittest | 0.38.0, pinned (tests only) | egui's own test harness: drives the interface in `cargo test`, without a window |
| toml | 1.2 | The `settings.toml` file and the French catalogue |
| dirs | 7 | The user's configuration folder |
| log, env_logger | 0.4, 0.11 | The log in the console |
| embed-resource | 3 | Icon and version information in the `.exe` |

eframe is pinned to one version because egui's API changes with every minor release, and the test harness must match
it exactly. To upgrade, change `eframe`, `egui_extras` and `egui_kittest` together, then run `cargo test` and the app.

## Theme

`docs/tokens.md` lists every colour of the light and dark palettes with its role and the texts that must stay
readable on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a
change.

The colours are the `Palette` structure of `src/theme.rs` (`light()` and `dark()`), all opaque. `theme::apply` writes
both modes into egui's two styles (text sizes, spacing, the colours of every state of a widget), so that egui's own
widgets wear the palette; the parts the app draws itself (title bar, pane, cards, switch) read the same palette
through `Look`, which the shell computes at each frame for the mode on screen.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#F3F3F3` | `#202020` | The window: title bar and navigation pane |
| `content` | `#FAFAFA` | `#272727` | The sheet a page lies on |
| `surface` | `#FFFFFF` | `#2E2E2E` | Cards, menus, tooltips, the dialog |
| `field` | `#FFFFFF` | `#1F1F1F` | Text fields |
| `control` / `control_hover` / `control_pressed` | `#F0F0F0` / `#E5E5E5` / `#D8D8D8` | `#3A3A3A` / `#444444` / `#4E4E4E` | Buttons and rows: at rest, under the pointer, pressed |
| `track` | `#E3E3E3` | `#474747` | Check boxes and radio buttons, the slider's rail, the progress bar's track, the switch when off |
| `border` / `control_border` | `#E2E2E2` / `#BDBDBD` | `#3D3D3D` / `#5C5C5C` | Outlines of cards and separators / of controls |
| `text` / `text_muted` | `#1B1B1B` / `#5D5D5D` | `#F3F3F3` / `#C2C2C2` | Text, secondary text |
| `accent` | `#005FB8` | `#60CDFF` | The accent when none is chosen |
| `success`, `warning`, `danger` | `#0F7B0F`, `#8A5300`, `#C42B1C` | `#6CCB5F`, `#FCE100`, `#FF99A4` | States |

The accent is the palette's own or the colour chosen in Appearance. `Accent::of` computes four shades from it for
each mode, so that any colour stays readable: `fill` (main buttons, the switch, the app's mark: the colour, moved
away from the cards until it stands out at 3:1), `on_fill` (black or white, whichever reads better on it), `soft`
(selected rows and tabs, selected text, the filled part of a slider and of a progress bar: the card tinted at 30%)
and `text` (links, the text of what is selected, the outline of what has the keyboard focus: at least 4.5:1 on
`soft`). A test checks them over a grid of colours.

| Constant | Value | Use |
| --- | --- | --- |
| `TITLEBAR_H` | 40 px | Title bar |
| `NAV_W` / `NAV_FOLDED_W` | 240 px / 52 px | Navigation pane |
| `ROW_H` / `CONTROL_H` | 36 px / 32 px | A row of the pane / buttons and fields |
| `RADIUS` / `RADIUS_SM` | 8 px / 6 px | Cards, the dialog / buttons, fields, rows |
| `PAGE_W` | 760 px | The widest a page's column gets |
| `TEXT_TITLE`, `TEXT_SUBTITLE`, `TEXT_BODY`, `TEXT_SMALL` | 24, 16, 14, 12 px | Text sizes |

The fonts are egui's own, built into the executable: Ubuntu Light for the interface, Hack for code. For the
characters they lack (emoji, other scripts), eframe looks among the system's fonts. The icons of the shell are drawn
with lines (`src/icons.rs`), so they need no font.

## Appearance settings

All of them are in the **Appearance** page, apply at once and are saved in `settings.toml` (`%APPDATA%\bodyshell` on
Windows, `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on macOS; `BODYSHELL_CONFIG_DIR`
points it elsewhere). The file is written at the first change.

| Setting | Key | Values | Default |
| --- | --- | --- | --- |
| Application theme | `theme` | `system`, `light`, `dark` | `system` |
| Accent colour | `accent_color` | empty (the theme's own) or `#RRGGBB`; 8 offered colours and a free field | empty |
| Language | `language` | `en`, `fr` | `en` |
| Navigation pane folded | `sidebar_collapsed` | `true`, `false` (button of the title bar, or Ctrl+B) | `false` |
| Reduce motion | `reduce_motion` | `true`, `false` (Appearance) | `false` |

Good to know:

- A key missing from the file takes its default, and so does a value the app does not know; a file that cannot be
  read gives the defaults, and the log says why. The app always starts.
- The file is written beside itself and then moved over, so a crash never leaves half a file.
- "System" follows the system's light or dark mode while the app runs, as the window reports it; where the system
  does not say, the app is dark.
- "Restore the default appearance" asks first, then brings back the theme and the accent; it keeps the language and
  the fold of the navigation pane.
- egui's own keys zoom the interface (Ctrl and +, -, 0); the zoom is not kept between runs.
- eframe's own storage is not used (its `persistence` feature is off): the app writes nothing but `settings.toml`.

## Languages

The interface is in English and in French; English is the default, whatever the system's language, and the language
is chosen in **Appearance > Language**.

Every text is written in English in the code and goes through `tr("…")`, or through `tr_with("… {name} …", &[…])`
when it holds values. A text kept in a `const` is marked with `tr_key("…")` and translated with `tr` where it is
shown. `locales/fr.toml` gives the French of each text, keyed by the English one. egui draws the interface again at
each frame, so a change of language shows at once.

To add a text: write it in English through `tr`, then add its line to `locales/fr.toml`. Two tests keep both in
step: one lists the texts of the code that have no French, the other the lines of the catalogue the code no longer
uses. The tests that drive the interface also fail on a character the built-in fonts cannot draw. To add a language,
see the head of `src/i18n.rs`.

## Components

The template offers the 24 base components every windowed bodyshell template has, under the same names
(`npx create-bodyshell list --components` lists them). egui's own widgets are used where egui has them, as they are
(`ui.button`, `TextEdit`, `ui.checkbox`, `ProgressBar`, `menu_button`, the tooltip, `Spinner`, `ui.separator`,
`CollapsingHeader`, and `TableBuilder` from `egui_extras`): they take the palette from egui's style. `src/widgets/`
adds what egui lacks, a file per component, each one a function that takes the `Ui`, the look and its value; the
state stays with the caller. `src/widgets.rs` declares them and re-exports them (`widgets::switch`, `widgets::card`…). It wraps egui's `ComboBox` and `Slider` to give them the keys they lack, and draws its own radio buttons,
which a group can keep out of Tab's way. Every one works with the keyboard as with the mouse and tells assistive technology
its role and its name, which the tests find it by.
<!-- @bodyshell:if gallery -->
The **Components** page shows all 24, and the tests drive each one with both.
<!-- @bodyshell:end -->

| Widget | Function | Keyboard |
| --- | --- | --- |
| Page header, section title, card, title over a line of text | `page_header`, `section`, `card`, `caption` | |
| A setting with its control at the right, or with a row of choices under it | `setting`, `setting_wide` | |
| Button filled with the accent, or with the danger colour; quiet; with an icon, or an icon alone | `accent_button`, `danger_button`, `quiet_button`, `icon_text_button`, `icon_button` | Space, Enter |
| A field under its label, with a hint or an error under it (for `TextEdit`, one line or several) | `field` | a click on the label focuses the field |
| Switch | `switch` | Space, Enter |
| Radio button, one choice of a group | `radio` | arrows, Home, End, Space, Enter |
| Colour to pick among others | `swatch` | arrows, Home, End, Space, Enter |
| A group of choices that is one stop of Tab, and that the arrows move through (radio buttons, swatches, tabs, a list's rows) | `Choices`, `Arrows` | arrows, Home, End |
| Combo box that also finds an option by its first letters | `select` | Enter, Space, Alt+Down, arrows, letters, Escape |
| Slider | `slider` | arrows, Page Up, Page Down, Home, End |
| Tabs | `tabs` | left and right arrows, Home, End, Space, Enter |
| List of rows that scrolls; Enter or a double click opens a row, which it returns | `list` | up and down arrows, Home, End, letters, Space, Enter |
| Table with a header that stays, sorted by a column, one row selected (`TableState`) | `table` | Enter on a column's name; arrows, Home, End on the rows |
| Menu opened from a button, which gives the focus back when it closes | `dropdown_menu` | Enter, Space, arrows, Escape |
| Tooltip shown for the pointer and for the keyboard's focus | `tooltip` | Escape hides it |
| Spinner, and a progress bar whose end is unknown | `spinner`, `busy_bar` | |
| Toasts at the bottom right, gone after a few seconds (`Toasts`, `toast.rs`'s `TOAST_SECONDS`) | `Toasts::push`, `Toasts::show` | never take the focus |
| Alert in a tone, with its icon, a title, a text and an optional action | `alert` with `Tone` | |
| Badge: neutral, accent, success, warning, danger | `badge` with `BadgeTone` | |
| What a page shows when it has nothing yet | `empty_state` | |
| Note in a tone: information, success, warning, danger | `note` with `Tone` | |
| The app's mark (`src/app.rs`) | `app::mark` | |
| Dialog with a title, content and buttons | `dialog`, `dialog_buttons` | Escape; Tab stays inside |
| Dialog that asks before an action, the action in the danger colour | `confirm` | Escape; the focus starts on Cancel |

Tab goes through the controls in the order of the eye. A group of choices (radio buttons, swatches, tabs, a list) is
one stop of Tab, at its chosen choice (`widgets::Choices`): inside it the arrows, Home and End move the focus and the
choice follows it, and the next Tab leaves the group; neither Tab nor an arrow that comes from outside chooses. A list
and a combo box also go to the first row whose name starts with the letters typed within a second of each other
(`widgets::type_to_find`); the same letter again goes on to the next such row. A dialog takes the focus when it
opens and gives it back when it closes; one that asks before an action puts the focus on Cancel, so that Enter does
no harm.

On Windows, the spinner and the progress bar whose end is unknown stand still when "Animation effects" is turned
off in the system's settings (`widgets::reduced_motion`, read once at start). egui does not say what the other
systems ask, and there they always move.

Each component can also be installed alone, into a project made by create-bodyshell or into any other Rust project
on eframe 0.38: `npx create-bodyshell add <component>`, with the registry's base item (theme, icons, translations,
the widgets' shared pieces) first in a project made otherwise. The registry's page,
[Installing an egui component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-egui-component),
says how. egui's check box, separator and collapsing header are egui's own widgets in the base's theme: their items
bring no file.

## Adding a page

1. In `src/app.rs`, add a variant to `Page`, its title and its icon (`title`, `icon`), and put it in `Page::MAIN`
   (top of the pane) or `Page::FOOTER` (foot of the pane). A new icon is a variant of `Icon` in `src/icons.rs`, with
   its lines in `paint`.
2. Create `src/pages/my_page.rs` with a function `show(ui: &mut egui::Ui, look: &Look, shell: &mut Shell)` that
   draws the page's header and its cards, and declare the module in `src/pages/mod.rs`.
3. Add the matching line in `Shell::content` (`src/app.rs`).
4. Add the French of the page's texts to `locales/fr.toml`; `cargo test` lists what is missing.

What a page keeps between two frames (the text of a field, an open dialog) goes in a `State` structure held by
`Shell`, as `src/pages/appearance.rs` does. For a saved setting, add a field to `Settings` (`src/settings.rs`: the
structure, `from_toml` and `to_toml`) and change it with `shell.change(ui.ctx(), |s| …)`, which applies and saves.
To show another page from a button, set `shell.page`.

## Renaming the application

| What | Where |
| --- | --- |
| Name of the package and of the executable | `Cargo.toml`: `name`, `[[bin]] name`, `description` |
| Name shown (title bar, taskbar, pages; the mark is its initial) | `src/main.rs`: `APP_NAME` |
| Settings folder | `src/settings.rs`: `APP_DIR`, and the `BODYSHELL_CONFIG_DIR` variable (`CONFIG_DIR_VAR`) |
| Name Windows shows (Task Manager, Open with) | `bodyshell.rc`: `FileDescription`, `ProductName`, `OriginalFilename`, `InternalName` |
| Resource file | rename `bodyshell.rc` and update its name in `build.rs` |
| Icon | replace `assets/bodyshell.ico` (and its name in `src/main.rs`, `build.rs` and the `.rc` file if you rename it); the window takes the largest PNG picture of the file |
| Version | `Cargo.toml`: `version` (shown in the About page and written in the `.exe`) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places. A test checks that the settings
folder and the variable carry the package's name, so that two apps never share their settings.

## Where this template differs

From the other desktop templates of create-bodyshell:

- The window is solid: no material of the system (Mica, Acrylic) and no veil.
- The accent is the palette's own or a chosen colour; the system's accent colour is not read.
- The window's buttons and its resizing edges are the app's, so Windows 11's snap layouts do not show over the
  maximize button.
- The fonts are egui's own rather than the system's, and there is no setting for the font or the text size.
- Texts are not selected with the mouse (`selectable_labels` is off in `src/theme.rs`), as in most desktop apps.

## Third-party licences

The template is under the MIT licence (`LICENSE`). The components it uses keep their licence: egui and eframe (MIT
or Apache-2.0), winit and AccessKit's winit adapter (Apache-2.0, whose text is in `LICENSE-APACHE-2.0.txt`), wgpu and
AccessKit (MIT or Apache-2.0), and the fonts egui builds into the executable: Ubuntu Light (Ubuntu Font Licence 1.0,
in `LICENSE-UBUNTU-FONT-1.0.txt`), Hack (MIT and the Bitstream Vera licence) and a few icons of emoji-icon-font
(MIT). The settings code (`src/settings.rs`) follows the `gpui` template, whose settings come from rustyfiles (MIT,
Özer Güzel): it was rewritten for this template. The details and the notices to keep are in
`THIRD_PARTY_NOTICES.md`, to ship with what you distribute.
