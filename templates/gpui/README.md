# Bodyshell, a Rust GPUI template

A desktop application template ready to use, taken from the interface of **rustyfiles** (MIT licence, Özer Güzel
"gelenmedya"): the same Fluent palette in light, dark and black, the same appearance settings, the same way of drawing
controls. The file manager itself, the HyperGlass material and rustyfiles' modified GPUI are not taken: the template
builds with the GPUI published on crates.io.

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack gpui --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | window and title bar, foldable navigation pane, Home, Appearance and About pages, base controls, the Fluent palette, the window's materials, theme folders, English and French (always there) |
| `gallery` | the Components page, which shows the 24 base components live, in their states, and its dialogs |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

Ctrl+B folds or opens the navigation pane. Ctrl+1 through Ctrl+9 open the corresponding visible page, counting from
the top of the pane. On macOS you can also use Command. These shortcuts do nothing with Shift or Alt held, or while a
control's pop-up is open.
<!-- @bodyshell:if gallery -->
They also wait while a dialog of the Components page is open.
<!-- @bodyshell:end -->

It needs Rust stable 1.100 or newer (GPUI 0.3.15 requires it; `rustup update stable` brings it) and, on Windows, the
Visual Studio C++ build tools (`winget install Microsoft.VisualStudio.2022.BuildTools`, "Desktop development with
C++" workload).

```powershell
cargo run                 # runs the application (debug)
cargo run --release       # optimised build, without a console
cargo test                # 11 unit tests (palette, settings, themes, slider, translations)
cargo build --release     # makes target\release\bodyshell.exe, which runs on its own
```

The first build downloads and compiles GPUI (several minutes); the next ones take a few seconds.

The template targets Windows 11. It also runs on Linux (`libxkbcommon-dev`, `libxkbcommon-x11-dev` and a Vulkan
driver) and on macOS, with a solid window on Linux. It was built and tested on Windows 11 and on Linux, and captured
on Linux; the look of the materials (Mica, Acrylic) is still to be checked by eye on a Windows 11 PC.

Environment variables that help while developing:

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps the settings and the themes in this folder (to try things without touching yours) |
| `BODYSHELL_NO_BACKDROP=1` | A solid window for this run, as on a system without materials |
| `RUST_LOG=debug` | A detailed log in the console (`warn` by default) |

## What the template holds

| Part | Where |
|---|---|
| Entry point, window options, name of the application | `src/main.rs` |
| Window: title bar drawn by the app, foldable navigation pane (240 px or 52 px), scrolling content area | `src/app.rs` |
| Home page | `src/pages/home.rs` |
| Appearance page (settings applied live) | `src/pages/appearance.rs` |
| About page | `src/pages/about.rs` |
| Light, dark and black palette, radii and heights | `src/theme.rs` |
| Base controls, the 24 base components | `src/controls.rs`, `src/controls/` |
| Settings and their file (`settings.toml`) | `src/settings.rs` |
| English and French | `src/i18n.rs`, `locales/fr.toml` |
| Theme folders (`theme.toml`) | `src/themes.rs`, `docs/themes.md`, `docs/themes/Nord` |
| The system's accent colour and its shades | `src/accent.rs` |
| What depends on the system: materials, animations, dark frame | `src/platform.rs` |
| Icon and name in the Windows executable | `build.rs`, `bodyshell.rc`, `assets/bodyshell.ico` |
| Static link of the C runtime on Windows | `.cargo/config.toml` |

<!-- @bodyshell:if gallery -->
The component gallery is in `src/pages/components.rs`.
<!-- @bodyshell:end -->

## Stack

| Part | Version | Role |
|---|---|---|
| Rust | edition 2024 | Language |
| gpui-kit | 0.12 (0.12.0 in `Cargo.lock`, with GPUI 0.3.15) | GPUI and gpui-component together: rendering, window, text input, tooltip, scrollbar, title bar |
| gpui-kit `test-support` | the same, for the tests only | GPUI's headless window, where the tests drive the dialog and the tooltip with the keys |
| Lucide | shipped with gpui-kit | Icons (`IconName`) |
| windows, windows-registry | 0.62, 0.6 | Dark frame (DWM), animation setting, accent colour, build number |
| serde, toml | 1, 0.9 | The `settings.toml` and `theme.toml` files, the French catalogue |
| dirs | 6 | The user's configuration folder |
| embed-resource | 3 | Icon and version information in the `.exe` |

## Theme

`docs/tokens.md` lists every colour of the light and dark palettes with its line and the texts that must stay readable
on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change. The
accent comes from the system, so it is not among them.

The palette is a `Palette` structure (`src/theme.rs`) computed at each draw by `Palette::for_window`: the chosen theme
(or the system's), the window made opaque when there is no material, then the colours of the theme folder over it.
Surfaces are translucent so that the window's material shows through.

| Token | Light | Dark | Black (OLED) | Use |
|---|---|---|---|---|
| `window_bg` | `#F3F3F3` at 30% | `#202020` at 40% | `#000000` | Window background, laid over the material |
| `content_bg` | `#FFFFFF` at 50% | `#141414` at 45% | `#000000` | Content sheet |
| `card_bg` | `#F9F9F9` | `#2C2C2C` | `#0A0A0A` | Opaque surfaces: menus, dialog |
| `tile_bg` | white at 70% | white at 5% | white at 4% | Cards laid on the content |
| `hover` / `pressed` | black at 4% / 7% | white at 6% / 10% | white at 8% / 12% | Hover and press, background of setting cards |
| `border` / `divider` | black at 7% | white at 8% / 7% | white at 14% / 12% | Outlines and separators |
| `text` | black at 90% | white at 94% | `#FFFFFF` | Main text |
| `text_secondary` / `text_tertiary` | black at 62% / 45% | white at 70% / 46% | white at 72% / 50% | Secondary texts |
| `accent` | the accent's `dark1` shade (`#005FB8` by default) | its `light2` shade (`#60CDFF` by default) | as dark | Main buttons, switches, selection |
| `accent_text` | `#FFFFFF` | black at 90% | black at 90% | Text laid on the accent |
| `selection` / `selection_border` | black at 6% / accent at 55% | white at 8.5% / accent at 55% | white at 11% / accent at 55% | Selected row |
| `danger` | `#C42B1C` | `#FF99A4` | `#FF99A4` | Errors, actions that cannot be undone |
| `success` / `warning` | `#0F7B0F` / `#9D5D00` | `#6CCB5F` / `#FCE100` | as dark | Toasts, alerts and badges that went well / that call for a look |

The other tokens (`titlebar_bg`, `sidebar_bg`, `bar_bg`, `tile_hover`, `tab_active`) are in `src/theme.rs`.

| Constant | Value | Use |
|---|---|---|
| `RADIUS` | 8 px | Cards, panes, dialog |
| `RADIUS_SM` | 6 px | Buttons, fields, rows |
| `ROW_H` | 30 px | Row of a list or a menu |
| `TITLEBAR_H` | 40 px | Title bar |

The font is Segoe UI Variable Text on Windows 11 (the system's elsewhere), at 16 px for 1 rem. Text sizes (`text_xs`,
`text_sm`, `text_lg`…) and spacing (`gap_2`, `p_4`…) are given in rem: the "Text size" setting scales them together.

## Appearance settings

All of them are in the **Appearance** page, apply at once and are saved in `settings.toml` (`%APPDATA%\bodyshell` on
Windows, `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on macOS).

| Setting | Key | Values | Default |
|---|---|---|---|
| Application theme | `theme` | `system`, `light`, `dark`, `black` (pure black, OLED) | `system` |
| Accent colour | `accent_color` | empty (the Windows colour) or `#RRGGBB`; 9 suggested colours and a free field | empty |
| Window material | `backdrop` | `mica`, `micaalt`, `acrylic`, `solid` | `mica` |
| Animations | `animations` | `system` (follows the Windows setting), `on`, `off` | `system` |
| Font | `font` | absent (the system's font) or an installed font | absent |
| Text size | `font_scale` | 87, 93, 100 or 112 (percent) | 100 |
| Language | `language` | `en`, `fr` | `en` |
| Theme folder | `theme_folder` | empty or the name of a folder of `themes` | empty |
| Navigation pane folded | `sidebar_collapsed` | `true`, `false` (button of the title bar) | `false` |

Good to know:

- Materials need Windows 11 22H2 (build 22621) or later. Below it, and on Linux, the window is solid and the setting
  is greyed out. On macOS, the system's blur stands in for the three materials.
- The black theme is always solid: nothing must show through on an OLED screen.
- Solid asks GPUI for an opaque window on every system, macOS included (`material_of` in `src/app.rs`).
- With no colour chosen, the accent follows Windows', with its light and dark shades (registry, `AccentPalette`). A
  chosen colour gets computed shades (`accent::from_color`).
- The window's frame follows the application's theme and not only the system's, so that Mica takes the right tint
  (`platform::set_window_dark`).
- A theme folder replaces colours of the palette without recompiling: see `docs/themes.md` and the Nord example.
- "Restore the default appearance" keeps the language and the fold of the navigation pane.

## Languages

The interface is in English and in French; English is the default, and the language is chosen in
**Appearance > Language**.

Every text is written in English in the code and goes through `tr("…")`, or through `tr_with("… {name} …", &[…])`
when it holds values. A text kept in a `const` is marked with `tr_key("…")` and translated with `tr` where it is
shown. `locales/fr.toml` gives the French of each text, keyed by the English one.

To add a text: write it in English through `tr`, then add its line to `locales/fr.toml`. Two tests keep both in
step: one lists the texts of the code that have no French, the other the lines of the catalogue the code no longer
uses. To add a language, see the head of `src/i18n.rs`.

## Components

Each control is a function that takes the palette and returns an element; the state stays with the caller (or in
`Ui`, for what only the interface needs: open menus and cards, the focus of the tooltips and of the dialog). The app has
the 24 base components every windowed template of create-bodyshell has, under the same names, and declares them in
`bodyshell.template.json` (`npx create-bodyshell list --stack gpui --components`). Each component has a file of its own
in `src/controls/` (`button.rs`, `dialog.rs`, `select.rs` …), and a few files hold what several of them share:
`common.rs` (the focus ring, the place of a setting's control), `keys.rs` (the keys that move a choice among items),
`tone.rs` (the tones of a badge, the kinds of a message), `heading.rs` (the page's titles) and `popup.rs` (the list the
drop-down list and the drop-down menu open). `src/controls.rs` declares them and re-exports what they offer, so a page
calls `controls::button` or `controls::dialog`, and keeps the `Ui` state they share. The manifest lists, for each
component, its file first, then the shared files it uses and the components it needs.

Every component stands on a small base that works alone, in a project that has none of this template's settings,
pages or platform code: `src/theme.rs` (the palette, the radii, `dress_components`), `src/accent.rs`, `src/i18n.rs`
with `locales/fr.toml`, `src/controls.rs` with the `Ui` state and none of the components, and the helpers of
`src/controls/` that any component may use (`common.rs`, `keys.rs`, `tone.rs`, `heading.rs`). It needs `gpui-kit`,
`serde`, `toml` and `log`. A window wears the palette `theme::set_source` gives, which `settings::init` calls with the
theme chosen, the material and the theme folder; without it, light or dark as the system is. In the same way
`accent::set_system` tells the accent where to read the system's own colour (`platform::accent_palette` reads
Windows'); without it, Fluent's blue.
<!-- @bodyshell:if gallery -->
The **Components** page shows them all, in their states; each one's block there is its example.
<!-- @bodyshell:end -->

Where gpui-component has the control, the app takes it and dresses it in the palette (`theme::dress_components`, at
each draw): the text fields, the multi-line text, the table, the spinner, the tooltip, the empty state and the
separator. The others are drawn here.

| Component | Function | It does |
|---|---|---|
| `button` | `button`, `button_of` with `ButtonKind`, `disabled_button`, `icon_button` | accent, standard, subtle and danger looks; icon and text, or icon alone named by its tooltip |
| `text-field` | `labelled_text_field`, `text_field` | label that focuses it, placeholder, hint or error, disabled (gpui-component's `Input`) |
| `textarea` | `textarea` | grows from 2 to 6 lines, then scrolls; label, hint, error (gpui-component's `Textarea`) |
| `checkbox` | `checkbox`, `checkbox_of` with `Check` | on, off and mixed; the label toggles it |
| `switch` | `switch`, `labelled_switch` | its state in words; the label toggles it |
| `radio-group` | `radio_group` | one Tab stop, the arrows move the choice |
| `select` | `dropdown` | Enter, Space or Alt+Down open it; arrows and first letters; Escape keeps the value |
| `slider` | `slider` | arrows, Page Up and Page Down, Home and End |
| `tabs` | `tabs` | one Tab stop, the arrows, Home and End move between the tabs |
| `list` | `list` with `ListSelection` | arrows, Home, End, first letters; Ctrl and Shift add; Enter or a double click opens |
| `table` | `table` | header in sight, sorting by a column, row selection (gpui-component's `DataTable`) |
| `dialog`, `confirm-dialog` | `dialog`, `confirm_dialog` | over a scrim; takes the focus on its first button, Tab and Shift+Tab stay inside (gpui-base's focus trap); Escape or a press outside closes it, and the focus goes back to what opened it |
| `dropdown-menu` | `menu_button` with `Choice` | icons, ticks, keys, separators, disabled items; arrows and Enter |
| `tooltip` | `with_tooltip`, as in `icon_button` (`tooltip_on_hover` for a control the keys do not reach) | after a short delay, on hover and when the keys bring the focus; Escape hides it (gpui-component's `Tooltip`) |
| `progress-bar` | `progress`, `progress_indeterminate` | a value, or a stretch that runs when the total is unknown |
| `spinner` | `spinner` | with its label; still where the animations are off (gpui-component's `Spinner`) |
| `toast` | `toast` with `Toast`, drawn by `toast_layer` | info, success, warning, error; an action; goes after 5 s, stays while hovered |
| `alert` | `alert` with `Severity` (`info_bar` for a line) | info, success, warning, error, each with its icon; title and action |
| `badge` | `badge_of` with `Tone`, `badge`, `chip` | neutral, accent, success, warning, danger |
| `empty-state` | `empty_state` | icon, title, text, action (gpui-component's `Empty`) |
| `card` | `card`, `panel`, `shell` | a setting row, or a free card with a title, content and actions |
| `separator` | `separator` | across or upright (gpui-component's `Separator`) |
| `collapsible` | `expander` and its rows `sub` | a press, Enter or Space opens it |

Page and section titles are `page_header` and `section`. Menus and lists stay inside the window and close on a click
beside them. The Tab key goes through the controls; a radio group, a tab row, a list and a slider are one stop each,
and their arrows move inside them. The controls one acts on carry their role and name for assistive technology.
`Shell::render` calls `controls::begin_frame` before the controls and `controls::end_frame` after the dialog: the
tooltips learn there where the focus is, and the dialog takes the focus and gives it back.

The tests cover what the controls compute (the keys of a slider, a list, a menu, a mixed check box), and drive the
dialog and the tooltip with the keys in GPUI's headless window (the `driven` tests of `src/controls/dialog.rs` and
`src/controls/tooltip.rs`, with gpui-kit's `test-support`, which only the tests take). The rest is to check by hand in the gallery after a change: each component with the mouse
and the keyboard, in the light and dark themes and in both languages.

Each component also installs alone into another `gpui-kit` 0.12 project, one this tool did not make. At its root,
`npx create-bodyshell add <component> --stack gpui` brings the base first (the files above, and the crates `serde`,
`toml` and `log`), then the component's files, the components it needs, its lines in `src/controls.rs` and its French
texts in `locales/fr.toml`; installing again changes nothing. The project declares `mod controls;` and the base's
other modules, takes the toolkit's test support for the tests (`[dev-dependencies]`), and calls
`controls::begin_frame` and `controls::end_frame` around its draw. Each component has a page in the Bodyshell
repository, under `registry/gpui/docs/`, and the registry's README gives the install step by step, from `cargo new` to
the first build: [Installing a gpui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-gpui-component).

## Adding a page

1. In `src/app.rs`, add a variant to `Page`, its title and its icon (`title`, `icon`), and put it in `Page::MAIN`
   (top of the pane) or `Page::FOOTER` (foot of the pane).
2. Create `src/pages/my_page.rs` with a function `render(shell, p, cx) -> Vec<AnyElement>` that returns the page's
   cards, and declare the module in `src/pages/mod.rs`.
3. Add the matching line in `Shell::page_body` (`src/app.rs`).
4. Add the French of the page's texts to `locales/fr.toml`.

For a control to change the window's state, give it `act(cx, |shell, cx| …)`; for a saved setting, add a field to
`Settings` (`src/settings.rs`) and change it with `settings::update(cx, |s| …)`.

## Renaming the application

| What | Where |
|---|---|
| Name of the package and of the executable | `Cargo.toml`: `name`, `[[bin]] name`, `description` |
| Name shown and desktop identifier | `src/main.rs`: `APP_NAME`, `APP_ID` |
| Settings folder | `src/settings.rs`: `APP_DIR`, and the `BODYSHELL_CONFIG_DIR` variable |
| Variable that tests the materials | `src/platform.rs`: `BODYSHELL_NO_BACKDROP` |
| Name Windows shows (Task Manager, Open with) | `bodyshell.rc`: `FileDescription`, `ProductName`, `OriginalFilename`, `InternalName` |
| Resource file | rename `bodyshell.rc` and update its name in `build.rs` |
| Icon | replace `assets/bodyshell.ico` (and its path in the `.rc` file if you rename it) |
| Emblem of the title bar and of the pages | `L::Shapes` in `src/app.rs`, `src/pages/home.rs`, `src/pages/about.rs` |
| Version | `Cargo.toml`: `version` (shown in the About page and written in the `.exe`) |
| Rights holder | `LICENSE`: add your copyright line, keeping rustyfiles' |

A search for `bodyshell` (whatever the case) in the project finds all these places.

## Differences from the source

- HyperGlass (rustyfiles' glass) and its GPUI modified for Windows are not taken; the materials are GPUI's own: Mica,
  Mica Alt, Acrylic, Solid.
- The file icons of theme folders, icon packs, the background image, the tint and the "Windows Explorer" mode belong
  to the file manager and were left out.
- The texts are written in English in the code, with a French catalogue (rustyfiles translates its texts from Turkish
  with its own language files).
- The text size goes through gpui-component's base size (`font_size`), which the window applies at each draw, instead
  of a call in the window's rendering.
- On Linux the window is always solid, and on macOS the blur replaces the three materials: rustyfiles targets Windows
  only.
- Added by the template: the Components page and the base components rustyfiles has no use for (dialogs, checkbox,
  radio group, menu, tabs, list, table, toasts, alerts, badges, spinner, empty state), the `success` and `warning`
  colours, the "Palette colours" card and the choice of language.

## Third-party licences

The template is under the MIT licence (`LICENSE`), with rustyfiles' copyright notice. The components it uses keep
their licence: gpui-kit, gpui-component and GPUI (Apache-2.0), Lucide (ISC), windows-rs (MIT or Apache-2.0), the Nord
palette of the example theme (MIT). The details are in `THIRD_PARTY_NOTICES.md`, to ship with what you distribute.
