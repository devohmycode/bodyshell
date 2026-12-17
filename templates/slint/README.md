# Bodyshell, a Rust Slint template

A desktop application template ready to use, in Rust with [Slint](https://slint.dev): a window without the system
frame and with its own title bar, a navigation pane that folds, Home, Appearance and About pages, base components
drawn in `.slint`, a Fluent palette in light and dark over the window's material (Mica, Mica Alt, Acrylic on
Windows 11), appearance settings kept between runs, and English and French bundled into the executable.

**Before you ship an app built from it, read [Licence](#licence): Slint's royalty-free licence asks for its logo in
the About page, which the template already shows.**

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack slint --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | window without frame and its own title bar, foldable navigation pane, Home, Appearance and About pages, base components, the Fluent palette, the window's materials, English and French (always there) |
| `gallery` | the Components page, which shows every base component live, and its dialog |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

Right-click a navigation row or press Ctrl+K to choose a page. Type its first letters or move with the arrows. Enter or a double click opens the page. Escape keeps the current page.

It needs Rust stable 1.95 or newer (Slint 1.19 requires it; `rustup update stable` brings it) and, on Windows, the
Visual Studio C++ build tools (`winget install Microsoft.VisualStudio.2022.BuildTools`, "Desktop development with
C++" workload).

```powershell
cargo run                 # runs the application (debug)
cargo run --release       # optimised build, without a console
cargo test                # settings, palette, translations, and the interface driven headless
cargo build --release     # makes target\release\bodyshell.exe, which runs on its own
```

The first build downloads and compiles Slint (a few minutes); the next ones take seconds.

The template targets Windows 11, where it was built, tested and run. Slint and winit also run on Linux and macOS,
with a solid window (materials are Windows 11's). CI builds the template and runs its tests on macOS too, without a
window; Linux was not tried: there it needs X11 or Wayland and an OpenGL driver. The look of the materials is still to
be judged by eye on a Windows 11 PC; `docs/window-trial.md` says what was measured.

Environment variables that help while developing:

| Variable | Effect |
| --- | --- |
| `BODYSHELL_CONFIG_DIR` | Keeps the settings in this folder (to try things without touching yours) |
| `RUST_LOG=debug` | A detailed log in the console (`warn` by default) |

## What the template holds

| Part | Where |
| --- | --- |
| Entry point, name of the application | `src/main.rs` |
| The settings in Rust: applied to the interface and the window, saved after each change | `src/app.rs` |
| Window: no system frame, title bar, navigation pane, content sheet | `ui/app.slint`, `ui/shell/title-bar.slint`, `ui/shell/nav-pane.slint` |
| The pages of the pane, and what Rust shares with the interface (`AppState`) | `ui/state.slint` |
| Home, Appearance and About pages | `ui/pages/home.slint`, `ui/pages/appearance.slint`, `ui/pages/about.slint` |
| Base components | `ui/components.slint` (one import) and `ui/components/` |
| Light and dark palette | `src/theme.rs` (colours), `ui/theme.slint` (accent, sizes, text sizes) |
| Settings and their file (`settings.toml`) | `src/settings.rs` |
| English and French | `src/i18n.rs`, `locales/fr/LC_MESSAGES/bodyshell.po` |
| What depends on the system: winit backend, materials, shadow, dark frame, icon | `src/platform.rs` |
| Icons of the interface (SVG) | `ui/icons/` |
| Compiling the interface, icon and name in the Windows executable | `build.rs`, `slint-project.json`, `bodyshell.rc`, `assets/bodyshell.ico` |
| Static link of the C runtime on Windows | `.cargo/config.toml` |
| What the window allows, and why the title bar is drawn this way | `docs/window-trial.md` |

<!-- @bodyshell:if gallery -->
The component gallery is in `ui/pages/gallery.slint`.
<!-- @bodyshell:end -->

## Stack

| Part | Version | Role |
| --- | --- | --- |
| Rust | edition 2024 | Language |
| Slint | 1.19.1, pinned (`=1.19.1`) | Interface: the `.slint` language compiled by `build.rs`, window, rendering (FemtoVG, OpenGL), translations, accessibility |
| winit | 0.30 (through Slint's `unstable-winit-030`) | The window's material, shadow, frame tint and icon |
| windows | 0.62 | The Windows build number (are materials available?) |
| serde, toml | 1, 0.9 | The `settings.toml` file |
| dirs | 6 | The user's configuration folder |
| embed-resource | 3 | Icon and version information in the `.exe` |
| i-slint-backend-testing | 1.19.1 (tests only) | Slint's headless backend, to drive the interface in `cargo test` |

Slint is pinned to one version because `unstable-winit-030` may change in any minor release, and the testing crate
must match Slint exactly. To upgrade, change `slint`, `slint-build` and `i-slint-backend-testing` together, then run
`cargo test` and the app.

## Theme

`docs/tokens.md` lists every colour of the light and dark palettes with its line and the texts that must stay readable
on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change.
The accent is not among them: it comes from the system or from the Appearance page.

The colours are the `Palette` structure of `src/theme.rs` (`light()` and `dark()`), which Rust gives to the `Theme`
global of `ui/theme.slint`; every component reads `Theme.c.<colour>`, so a change of mode redraws everything. Surfaces
are translucent so that the window's material shows through; without a material the window's background is opaque.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `window_bg` | `#F3F3F3` at 30% | `#202020` at 40% | Window background, laid over the material (opaque without one) |
| `content_bg` | white at 50% | `#3A3A3A` at 30% | Content sheet |
| `card_bg` | `#F9F9F9` | `#2C2C2C` | Opaque surfaces: the dialog |
| `tile_bg` / `tile_hover` | white at 70% / `#F9F9F9` at 50% | white at 5% / 8% | Cards laid on the content |
| `control_bg` / `control_hover` | white at 70% / `#F9F9F9` at 50% | white at 6% / 8% | Buttons and fields |
| `control_strong` | black at 45% | white at 55% | Outlines of checkboxes, radio buttons, switches; the slider's track |
| `border` / `divider` | black at 10% / 7% | white at 8% / 7% | Outlines and separators |
| `text` | black at 90% | `#FFFFFF` | Main text |
| `text_secondary` / `text_tertiary` | black at 62% / 45% | white at 79% / 54% | Secondary texts, hints |
| `accent_text` | `#FFFFFF` | `#000000` | Text laid on the accent |
| `hover` / `pressed` / `selection` | black at 4% / 7% / 6% | white at 6% / 10% / 8% | Hover, press, selected row |
| `danger` | `#C42B1C` | `#FF99A4` | Errors, actions that cannot be undone |
| `success` / `warning` | `#0F7B0F` / `#9D5D00` | `#6CCB5F` / `#FCE100` | Icons and badges of success and warning |
| `info_bg` / `success_bg` | `#F6F6F6` / `#DFF6DD` | `#2E2E2E` / `#393D1B` | Behind an information or success alert |
| `warning_bg` / `danger_bg` | `#FFF4CE` / `#FDE7E9` | `#433519` / `#442726` | Behind a warning or error alert |
| `overlay` | black at 30% | black at 50% | Behind a dialog |

The accent (`Theme.accent`) is the system's (Slint reads it from Windows, macOS or the desktop portal on Linux, with
a shade for each mode), or a chosen colour taken to the lightness of Windows' own accent shades (`Theme.shade`).

| Constant (`ui/theme.slint`) | Value | Use |
| --- | --- | --- |
| `radius` / `radius-sm` | 8 px / 4 px | Cards, panes, dialog / buttons, fields |
| `control-height` | 32 px | Buttons, fields, rows |
| `titlebar-height` | 40 px | Title bar |
| `pane-width` / `pane-folded-width` | 240 px / 48 px | Navigation pane |
| `caption`, `body`, `subtitle`, `title` | 12, 14, 20, 28 px | Text sizes |

## Appearance settings

All of them are in the **Appearance** page, apply at once and are saved in `settings.toml` (`%APPDATA%\bodyshell` on
Windows, `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on macOS). The file is written at
the first change.

| Setting | Key | Values | Default |
| --- | --- | --- | --- |
| Application theme | `theme` | `system`, `light`, `dark` | `system` |
| Accent colour | `accent_color` | empty (the system's colour) or `#RRGGBB`; 10 suggested colours and a free field | empty |
| Window material | `backdrop` | `mica`, `micaalt`, `acrylic`, `solid` | `mica` |
| Language | `language` | `en`, `fr` | `en` |
| Navigation pane folded | `sidebar_collapsed` | `true`, `false` (button of the title bar) | `false` |

Good to know:

- Materials need Windows 11 22H2 (build 22621) or later. Below it, and on Linux and macOS, the window is solid and the
  setting is greyed out.
- The window's frame follows the application's theme, so that Mica takes the right tint. "Follow the system" tracks
  a change of the system's mode while the app runs on Windows (the window reports it); elsewhere that was not tried.
- "Restore the default appearance" keeps the language and the fold of the navigation pane.
- A file that cannot be read gives the defaults, and the log says why.

## Languages

The interface is in English and in French; English is the default, whatever the system's language, and the language
is chosen in **Appearance > Language**.

Every text is written in English in the `.slint` files and marked with Slint's `@tr("…")` (`@tr("Hello, {}!", name)`
for values, `@tr("{n} item" | "{n} items" % count)` for plurals). `locales/fr/LC_MESSAGES/bodyshell.po`, a gettext
catalogue named after the package, gives the French of each text, keyed by the English one; `build.rs` bundles it
into the executable, so nothing is read from disk at run time.

To add a text: write it in English through `@tr`, then add its entry to the `.po` file. Three tests keep both in step:
one lists the texts of the interface that have no French, one the entries of the catalogue the interface no longer
uses (and checks that `{}` values match), and one the texts shown without `@tr`. The catalogue is plain gettext, so
gettext editors open it; `slint-tr-extractor --no-default-translation-context` lists the texts of the `.slint` files
in the same form. To add a language, see the head of `src/i18n.rs`.

## Components

Each component of `ui/components.slint` draws itself with the palette and works with the keyboard as with the mouse:
Tab reaches it (with an outline when the focus comes from the keyboard), Space or Enter presses it, the arrows move a
choice. They carry their accessibility role and label, which screen readers and the tests use.
<!-- @bodyshell:if gallery -->
The **Components** page shows them all, and a test drives each one with both.
<!-- @bodyshell:end -->

| Component | Name | Keyboard |
| --- | --- | --- |
| Standard, accent, subtle and danger button, with an optional icon and tooltip | `Button` with `ButtonKind` | Space, Enter |
| Checkbox (on, off or mixed), switch | `CheckBox`, `Switch` | Space |
| Radio buttons | `RadioGroup` | arrows, Home, End |
| Drop-down list | `Select` | Enter, Space, Alt+Down, arrows, Home, End, first letters, Escape |
| Slider, progress bar (indeterminate while the total is unknown) | `Slider`, `ProgressBar` | arrows, Page Up, Page Down, Home, End |
| Busy indicator | `Spinner` | |
| One-line text field, text area, with a label, a hint and an error message | `TextField`, `TextArea` | typing, Enter |
| List that scrolls, one row selected or several | `ListBox` | arrows, Page Up, Page Down, Home, End, first letters, Enter; with several rows, Shift, Ctrl, Space, Ctrl+A |
| Tabs | `Tabs` | arrows, Home, End, Enter, Space |
| Table with a header that sorts | `StandardTableView` (Slint's own) | arrows |
| Menu opened from a button | `DropdownMenu` with `MenuEntry` | Enter, Space, Down, arrows, Home, End, Escape |
| Tooltip | `Button`'s `tooltip`, or `TooltipTrigger` | Escape |
| Message in the page, notification that goes away | `Alert`, `ToastState.show(…)` with `Severity` | |
| Badge, empty state, separator | `Badge` with `BadgeKind`, `EmptyState`, `Separator` | |
| Section that opens and closes | `Collapsible` | Enter, Space |
| Page frame and title, section title, setting card, free card | `PageView`, `SectionTitle`, `Card`, `Panel` | |
| Modal dialog, question before an action that cannot be undone | `Dialog`, `ConfirmDialog` | Enter, Escape, Tab between its buttons |

`Tabs` replaces Slint's `TabWidget`, which neither takes the focus on a click nor brings the keyboard back to the
selected tab. Its panels are its children, one `if` per tab: `if tabs.current-index == 0: Panel { … }`.

A mixed `CheckBox` cannot be announced as mixed. Slint 1.19 gives a checkbox two accessible states only:
`accessible-checked` is a `bool`, and Slint hands AccessKit checked or not checked, never the mixed state that
AccessKit has. So a mixed box tells screen readers it is not checked, then says "Mixed" as its value, translated like
the rest of the interface. On Windows, UI Automation reads it as a check box with a toggle state of Off and a value of
"Mixed"; once ticked, On and no value. When Slint hands over a mixed state, the `accessible-checked` and
`accessible-value` lines of `CheckBox` in `ui/components/checkbox.slint` are the ones to change.

A dialog goes at the root of the window (`ui/app.slint`), shown by an `if`, so that it covers everything. The toast
and the tooltip are drawn there too, over everything, by `ToastLayer` and `TooltipLayer`: show a toast with
`ToastState.show(severity, title, text, action)` from Slint, or `ui.global::<ToastState>().invoke_show(…)` from Rust.

Slint skips every `animate` when Windows asks for less motion (Settings > Accessibility > Visual effects > Animation
effects); `Theme.reduced-motion` carries the same setting for what moves on its own, such as the spinner, which then
stands still.

Each component also installs alone into another Slint 1.19.1 project, one this tool did not make. At its root,
`npx create-bodyshell add <component> --stack slint` brings the base first (`ui/theme.slint`, `ui/components.slint`,
`ui/components/focus-ring.slint`, `ui/components/layout.slint`, `src/theme.rs`, `src/i18n.rs`, and the crates `serde`
and `log`), then the component's file and icons, the components it needs, its line in `ui/components.slint` and its
French texts in `locales/fr/LC_MESSAGES/<package>.po`; installing again changes nothing. That project compiles its
entry file with slint-build in the Fluent style with the translations bundled, exports `Theme` and `Colors` from it,
and gives `Theme` its palettes from `src/theme.rs`. Each component has a page in devohmycode/bodyshell, under
`registry/slint/docs/`.

## Adding a page

1. In `ui/state.slint`, add a value to `Page`.
2. Create `ui/pages/my-page.slint` with `export component MyPage inherits PageView { title: @tr("My page"); … }`.
3. In `ui/shell/nav-pane.slint`, add a `NavItem` for it (at the top of the pane, or at its foot), with an icon of
   `ui/icons/`.
4. In `ui/app.slint`, import the page and add `if AppState.page == Page.my-page: MyPage { }`.
5. Add the French of the page's texts to the `.po` file; `cargo test` lists what is missing.

For a page to change a saved setting, add a field to `Settings` (`src/settings.rs`), a property and a callback to
`AppState` (`ui/state.slint`), and connect them in `src/app.rs` (`wire` and `apply`).

## Renaming the application

| What | Where |
| --- | --- |
| Name of the package and of the executable | `Cargo.toml`: `name`, `[[bin]] name`, `description` |
| Name shown (title bar, taskbar, pages; the mark is its initial) | `src/main.rs`: `APP_NAME` |
| Settings folder | `src/settings.rs`: `APP_DIR`, and the `BODYSHELL_CONFIG_DIR` variable |
| French catalogue | rename `locales/fr/LC_MESSAGES/bodyshell.po` after the new package name: Slint looks it up by that name |
| Name Windows shows (Task Manager, Open with) | `bodyshell.rc`: `FileDescription`, `ProductName`, `OriginalFilename`, `InternalName` |
| Resource file | rename `bodyshell.rc` and update its name in `build.rs` |
| Icon | replace `assets/bodyshell.ico` (and its path in the `.rc` file if you rename it); the title bar's mark is drawn |
| Version | `Cargo.toml`: `version` (shown in the About page and written in the `.exe`) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places.

## Licence

The template's own code is under the MIT licence (`LICENSE`). Slint, which the app links, is offered under three
licences, and whoever distributes the app chooses one:

| Slint licence | For | What it asks |
| --- | --- | --- |
| Royalty-free Desktop, Mobile and Web Applications License 2.0 (the template is set up for it) | desktop, mobile and web apps, closed or open source, free of charge | Show Slint's `AboutSlint` widget in an About screen reached from the app's top-level menu (or the Slint badge on a public web page). Not for embedded systems; do not expose Slint's APIs; keep Slint's licence notices |
| GNU GPL version 3 | open-source apps, embedded included | The app as distributed, with Slint, falls under the GPL: its source goes with it |
| Slint Software License 3.0 (paid) | closed-source apps on any platform, embedded included | A contract with SixtyFPS GmbH: https://slint.dev/pricing |

So a desktop app generated from this template, distributed as it is, falls under the royalty-free licence: its About
page shows `AboutSlint` (`ui/pages/about.slint`), which meets the attribution condition. Keep it there, or choose the
GPL or a paid licence. The app's own sources can stay MIT whichever you pick. The licence texts are linked from
`THIRD_PARTY_NOTICES.md`.

## Third-party licences

The components the app uses keep their licence: Slint (see above), winit (Apache-2.0), FemtoVG, AccessKit and
windows-rs (MIT or Apache-2.0), serde, toml, dirs, log and env_logger (MIT or Apache-2.0). The icons of `ui/icons/`
were drawn for the template (MIT). The details are in `THIRD_PARTY_NOTICES.md`, to ship with what you distribute.
