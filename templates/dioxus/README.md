# Bodyshell

A desktop application template in Rust on **Dioxus** 0.7 and its desktop renderer: the interface is HTML and CSS,
written in `rsx!`, shown in the system's web view (WebView2 on Windows). It builds with plain `cargo`; the `dx` CLI
is not needed. The window is frameless, with a title bar drawn by the app and a navigation pane that folds to its
icons; the style sheets take up the CSS tokens and the look of Bodyshell's Vue template (`templates/vue` in the Bodyshell
repository), its frosted overlay included.

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack dioxus --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` (the default) |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | frameless window and its title bar, foldable navigation pane, Home, Appearance and About pages, light and dark themes, accent colour, frosted veil, the 24 base components, settings in `settings.toml`, English and French (always there) |
| `glass` | components of liquid glass drawn in WebGL2 over a picture of what lies under them: a stage and its settings, and on it buttons, controls, a field, menus, a dialog, a popover, a search, accordions, toasts and a sweep, with a CSS fallback |
| `gallery` | the Gallery page, which shows the 24 base components live, each with its states; with `glass`, the Glass page |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

Right-click in the navigation pane or press Ctrl+K (Command+K on macOS) to search the pages. Use the arrows and Enter to open a match, or Escape to cancel.

It needs Rust stable 1.88 or newer (`rustup update stable` brings it) and, on Windows, the Visual Studio C++ build
tools (`winget install Microsoft.VisualStudio.2022.BuildTools`, "Desktop development with C++" workload) and the
WebView2 runtime, which Windows 11 has. On Linux, the web view is WebKitGTK: install `libwebkit2gtk-4.1-dev`,
`libgtk-3-dev` and `libxdo-dev` (Debian and Ubuntu names).

```powershell
cargo run                 # runs the application (debug)
cargo run --release       # optimised build, without a console
cargo test                # unit tests (settings file, theme and accent colour, keys of the list, the table and the tabs, translations)
cargo build --release     # makes target\release\bodyshell-dioxus.exe
```

The first build downloads and compiles Dioxus and the web view's crates (a minute or two); the next ones take a few
seconds. There is no live reload with plain `cargo`: run `cargo run` again after a change, or use `dx serve` if you
install the Dioxus CLI (`cargo install dioxus-cli`).

The template was built and run on Windows 11 (window, title bar buttons, every page, the keyboard and the settings
file checked there). CI builds it and runs its tests on macOS too, without a window; Linux is not tested yet.

Environment variables that help while developing:

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps the settings in this folder (to try things without touching yours) |
| `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9222` | Windows: opens the web view to a debugger at `http://127.0.0.1:9222` |

In a debug build, a right-click on the window offers **Inspect**: the web view's developer tools, to look at the page
and its styles.

## What the template holds

| Part | Where |
|---|---|
| Entry point, window options, name, identifier and icon of the application | `src/main.rs` |
| Window: title bar drawn by the app, navigation pane (232 px or 52 px), content area, frosted veil, resize edges | `src/app.rs` |
| Home page | `src/pages/home.rs` |
| Appearance page (settings applied live) | `src/pages/appearance.rs` |
| About page | `src/pages/about.rs` |
| Colours of the light and dark themes (the Vue template's tokens) | `src/styles/theme.css` |
| Title bar, navigation pane, pages, frosted veil | `src/styles/shell.css` |
| Look of the base components: each one's beside it, and what they share | `src/components/*.css`, `src/styles/components.css` |
| Style sheets read into the binary, light or dark class, accent colour | `src/theme.rs` |
| Base components and icons | `src/components/` |
| Settings and their file (`settings.toml`) | `src/settings.rs` |
| English and French | `src/i18n.rs`, `locales/fr.toml` |
| Icon and name in the Windows executable | `build.rs`, `bodyshell.rc`, `assets/bodyshell.ico` |
<!-- @bodyshell:if gallery -->
| Gallery page, every component live | `src/pages/gallery.rs` |
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->
| Liquid glass components, and their engine in JavaScript | `src/components/glass/`, `src/components/glass/js/` |
| Look of the glass components and their CSS fallback | `src/styles/glass.css` |
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass && gallery -->
| Glass page, every glass component on its stage | `src/pages/glass.rs`, `src/pages/glass_pair.js` |
<!-- @bodyshell:end -->

The title bar moves the window; a double click on it maximizes or restores it. On Windows the
system draws the window's shadow, and its invisible edge resizes the window from the left, the right and the bottom;
the app draws the top edge. On other systems the app draws all four edges.

## Stack

| Part | Version | Role |
|---|---|---|
| Rust | edition 2024, 1.88 or newer | Language |
| Dioxus | 0.7.10 (pinned), features `desktop`, `macro`, `html`, `signals`, `hooks`, `launch`, `document` | Components in `rsx!`, signals, the desktop renderer |
| tao, wry | 0.34, 0.53 (through Dioxus) | Window and web view |
| WebView2 | the system's | Draws the page on Windows |
| tokio | 1 (`time`) | The notifications' timer, on the runtime Dioxus desktop runs |
| serde, toml | 1, 0.9 | The `settings.toml` file and the French catalogue |
| dirs | 6 | The user's configuration folder |
| windows | 0.61 (`Win32_UI_Shell`) | The app's identifier for the taskbar |
| embed-resource | 3 | Icon and version information in the `.exe` |
| Lucide | outlines copied into `src/components/icons.rs` | Icons |

## Theme

`docs/tokens.md` lists every colour of the light and dark themes with its role and the texts that must stay readable
on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change.
Every pair reaches 4.5:1 in both themes, the threshold for text: the accent, `--danger`, `--success` and `--warning`
are text too (a toast's action, a field's error, the badges), not only borders and icons. On their own faint tint (a
badge, the danger button) they read a little lower, from 3.9:1 to 4.7:1; the pairs do not measure that.

The colours are CSS custom properties in `src/styles/theme.css`: light on `:root`, dark on `:root.dark`. They are the
Vue template's, with the same names, and each is an HSL triplet used as `hsl(var(--fg))` or `hsl(var(--panel) / 72%)`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `220 14% 96%` | `225 12% 13%` | Window background |
| `--bg-deep` | `220 16% 93%` | `225 14% 11%` | Title bar and navigation pane (at 70%) |
| `--panel` | `0 0% 100%` | `225 10% 17%` | Cards (at `--panel-alpha`: 92%, 84%) |
| `--nested` | `220 14% 97%` | `225 12% 14.5%` | The part under a card's main row |
| `--fg` / `--muted` | `222 14% 16%` / `220 8% 42%` | `0 0% 78%` / `0 0% 62%` | Text, secondary text |
| `--line` | `220 10% 86%` | `225 8% 24%` | Borders and separators |
| `--accent` / `--accent-fg` | `200 16% 36%` / white | `198 14% 56%` / `210 20% 3%` (near-black) | Accent, text on it |
| `--input` | `220 12% 94%` | `225 10% 15%` | Fields and buttons |
| `--danger`, `--success`, `--warning` | red, green, amber | lighter shades | States |

| Constant | Value | Use |
|---|---|---|
| `--radius` / `--radius-sm` / `--radius-lg` | 8 px / 6 px / 12 px | Cards and buttons / rows / dialog |
| `--bar-height` | 40 px | Title bar |
| `--nav-width` / `--nav-width-folded` | 232 px / 52 px | Navigation pane |
| `--dialog-blur` | 8 px | Blur behind the dialog |

A small script in the page's head (`src/theme.rs`) puts the `dark` class on `<html>` before the first paint and keeps
it in step with the setting and, for "System", with the system's choice. A chosen accent colour replaces `--accent`
and `--accent-fg` in both modes: as chosen in light, lightened to at least 60% in dark, with white text or the dark
theme's near-black, whichever reads better. On the eight suggested colours that text reaches 4.5:1 in both modes.

The **frosted veil** is the Vue template's overlay (`VisualOverlay.vue`) done in CSS only: a misty picture painted
with gradients, blurred by 64 px and enlarged a little, at a low opacity, and a fine grain from an SVG noise filter;
it lies over the whole window and never takes the pointer (`.veil` in `src/styles/shell.css`). The dialog and the
notifications stay above it.

The font is Segoe UI Variable on Windows 11 (Segoe UI, then the system's, elsewhere), at 15 px.

## Appearance settings

All of them are in the **Appearance** page, apply at once and are saved in `settings.toml` (`%APPDATA%\bodyshell-dioxus`
on Windows, `~/.config/bodyshell-dioxus` on Linux, `~/Library/Application Support/bodyshell-dioxus` on macOS;
`BODYSHELL_CONFIG_DIR` points it elsewhere).

| Setting | Key | Values | Default |
|---|---|---|---|
| Application theme | `theme` | `system`, `light`, `dark` | `system` |
| Accent colour | `accent_color` | empty (the theme's own) or `#RRGGBB`; 8 suggested colours and a free field | empty |
| Frosted veil | `veil` | `true`, `false` | `true` |
| Strength of the veil | `veil_strength` | 0 to 40 (percent of opacity) | 15 |
| Language | `language` | `en`, `fr` | `en` |
| Navigation pane folded | `nav_folded` | `true`, `false` (button at the top of the pane) | `false` |

Good to know:

- A key missing from the file takes its default, and a file that cannot be read gives the defaults: the app always
  starts.
- The file is written beside itself and then moved over, so a crash never leaves half a file.
- "Restore the default appearance" asks first, then brings back the theme, the accent and the veil; it keeps the
  language and the fold of the navigation pane.
- The web view keeps its own data (cache) in `%LOCALAPPDATA%\bodyshell-dioxus` on Windows; the app stores nothing there.

## Languages

The interface is in English and in French; English is the default (not the system's language), and the language is
chosen in **Appearance > Language**.

Every text is written in English in the code and goes through `tr("…")`, or through `tr_with("… {name} …", &[…])`
when it holds values. A text kept in a `const` is marked with `tr_key("…")` and translated with `tr` where it is
shown. `locales/fr.toml` gives the French of each text, keyed by the English one. A component that shows a text
follows the language through `tr`, so it is drawn again when the language changes.

To add a text: write it in English through `tr`, then add its line to `locales/fr.toml`. Two tests keep both in
step: one lists the texts of the code that have no French, the other the lines of the catalogue the code no longer
uses. To add a language, see the head of `src/i18n.rs`.

As the catalogue is keyed by the English text, one English text has one French text wherever it shows. When the
same English word needs two French words (the verb "Archive", "Archiver", and the folder, "Archives"), write two
English texts ("Archive" and "Archives").

## Components

Each component of `src/components/` is written in `rsx!` and takes its value and a callback; the state stays with the
caller. Each one is a native element (`button`, `input`) or carries its ARIA role and its keys, so it works with the
keyboard as with the mouse. Each one has a file of its own and its style sheet beside it (`button.rs` and
`button.css`), on the theme's tokens; `src/styles/components.css` holds what they share. `src/components/mod.rs`
declares them and gathers their style sheets, each component's lines in a block of its own, so that one can be added
alone (`npx create-bodyshell add <name>`) or taken into another Dioxus project ([the registry](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-dioxus-component)).

They are the 24 base components every windowed Bodyshell template offers under the same names (the first column);
`npx create-bodyshell list --components` lists them and `show <name>` describes one.
<!-- @bodyshell:if gallery -->
The **Gallery** page shows them all, live, with their states; each example there is marked with its name.
<!-- @bodyshell:end -->

| Name | Component | Keyboard |
|---|---|---|
| `button` | `Button` (standard, accent, subtle, danger, disabled, with an icon), `IconButton` | Tab, Enter, Space |
| `text-field` | `TextField` (label, placeholder, hint, error, disabled, `onenter`) | typing, Enter |
| `textarea` | `TextArea` (grows from `rows` to `max_rows` lines, then scrolls; same label, hint and error) | typing |
| `checkbox` | `Checkbox` (on, off, `mixed`) | Space |
| `switch` | `Switch` | Space |
| `radio-group` | `Choice` (segments), `Swatches` (colours): radio buttons of one group | arrows |
| `select` | `Select` | Enter, Space, Alt+Down or the arrows open; arrows, Home, End, Page Up, Page Down, first letters; Enter or Space choose; Escape closes unchanged |
| `slider` | `Slider` (`oninput` while it moves, `onchange` once let go) | arrows, Page Up, Page Down, Home, End |
| `tabs` | `Tabs` | left and right arrows, Home, End; Tab into the panel |
| `list` | `ListBox` (`onopen`) | up and down arrows, Home, End, first letters; Enter or a double click opens |
| `table` | `Table` with `Column` (sortable, numeric), `next_sort` | Tab to the table, then arrows, Home, End, Page Up, Page Down; Enter or a double click opens; header buttons sort |
| `dialog` | `Dialog` | takes the focus, keeps Tab inside, Escape closes, gives the focus back |
| `confirm-dialog` | `Dialog` with `danger` | the focus starts on Cancel; Escape cancels |
| `dropdown-menu` | `DropdownMenu` with `MenuItem` (actions, ticked items, separators, disabled items, shortcuts) | Enter, Space or Down open on the first item, Up on the last; arrows round the items, Home, End, first letters; Enter or Space choose; Escape or Tab close and give the focus back |
| `tooltip` | `Tooltip` around a control | shown on hover and on focus after half a second; Escape hides it |
| `progress-bar` | `ProgressBar` (a value from 0 to 100, or `None` while the total is unknown) | (not focusable) |
| `spinner` | `Spinner` (label shown or only read aloud) | (not focusable) |
| `toast` | `notify(kind, text)`, `notify_with_action(kind, text, label, action)` and `ToastHost` | Tab to its buttons; it never takes the focus |
| `alert` | `Alert` with `AlertKind` (info, success, warning, error), an optional action as its children | (its action) |
| `badge` | `Badge` with `BadgeKind` (neutral, accent, success, warning, danger) | (not focusable) |
| `empty-state` | `EmptyState` (icon, title, text, an optional action as its children) | (its action) |
| `card` | `SettingCard`, `Panel` | (layout) |
| `separator` | `Separator` (`vertical`) | (not focusable) |
| `collapsible` | `Collapsible` | Enter, Space |

Also: `PageHeader` and `Section` (layout), `Icon` with `IconName` (hidden from screen readers).

`cargo test` covers the keys that are pure functions: the moves of the list, the tabs, the select, the menu and the
table, the search by first letters, and the table's sort. The rest was checked by hand in the app, on Windows 11 with
WebView2 (2026-12-05): the select and the menu with the mouse and the keys (Escape leaves the value, focus given back),
the table's sort and its header kept in sight, the tooltip on hover and on focus, the toast kept under the pointer and
its action, the mixed checkbox, the spinner that stops. The light theme and reduced motion were not looked at by hand.
<!-- @bodyshell:if glass -->

### Liquid glass

The Solid and React templates' liquid glass, ported to Dioxus (module `glass`, in `src/components/glass/`).
`GlassStage` is a stage: its children are what the glass lies over, and the glass components inside it draw on one
canvas over a picture of them, in WebGL2 (one context for the whole window). The glass bends, magnifies, splits and
frosts that picture, and lights where it is pressed. On the stage: `GlassButton` (two buttons pulled together melt
into one), `GlassActionButton` (its arrow floats apart as a droplet), `GlassButtonGroup` with
`GlassButtonGroupBody` and `GlassButtonGroupItem`, `GlassSlideToConfirm`, `GlassTabs`, `GlassSwitch`,
`GlassCheckbox`, `GlassSlider`, `GlassCard`, `GlassBadge`, `GlassInput` (its clear button pinches off as a droplet),
`GlassDialog`, `GlassSelect`, `GlassDropdownMenu`, `GlassPopover`, `GlassMenu` (with a submenu), `GlassSearch` (its
layers bud off as droplets), `GlassAccordion` (pills that grow into cards), `GlassAccordionTiles`, `GlassToaster`
and `GlassSweep` (a wave of colour turns the stage); `GlassSwap` changes a label letter by letter.

```rust
GlassStage { class: "my-stage",
    div { class: "my-backdrop", "aria-hidden": "true" } // what the glass lies over
    GlassButton { onclick: move |_| save(),
        GlassSwap { text: if saved() { tr("Saved") } else { tr("Save") } }
    }
}
```

A stage's lens takes a `preset` (`LensPreset::Clear`, `Frosted` or `Thick`) or a `lens` (`LensSettings`: bend at the
rim, magnify, colour split, frost, tint, bevel width); `pull: false` keeps held glass in place. `GlassConfig` gives
every stage and label inside it these defaults and the tempo of label changes (`SwapTempo`); its properties may
change, and the glass follows. Components hold no text: labels come through their properties. The controls take
their value (`checked`, `value`, `open`) and call back with the new one (`onchange`); the action button, the slide to
confirm and the sweep hand their action a `GlassDone`, to call `succeed()` once it is done (or `fail()`). The menus
take `GlassMenuItem`s and give back the id of the one chosen (`onselect`); the search takes its layers
(`GlassSearchLayer`) and finds in them itself. The toaster shows the toasts of `use_glass_toasts()`, and the sweep's
handle (`use_glass_sweep()`) turns its stage from a side:

```rust
let toasts = use_glass_toasts();
GlassToaster { toasts, label: tr("News"), title: tr("News"), show_less: tr("Show less"), clear: tr("Clear all") }
GlassButton { onclick: move |_| toasts.notify(GlassToast { title: tr("Saved").into(), ..Default::default() }),
    {tr("Save")}
}
```

The pill accordion and the tiles open and close their items themselves once mounted (their parts read the rows
once, kept by their place); `value` tells which one is open and follows them.

How it is built: Dioxus has no bundler here, so the engine (the lens shader, the springs, the picture, the stage) and
the per-frame motion of each component stay JavaScript, in `src/components/glass/js/`. Rust reads those files into
the binary and puts them in the page's head as one script that defines the global `Glass`
(`src/components/glass/mod.rs`). Each component renders its markup in `rsx!`, mounts its part by the id of its
element once it is on the page (`Glass.mount`), passes its properties again when they change (`Glass.set`) and takes
it off when it goes (`Glass.unmount`). The value lives in Rust; what the glass decides (a switch dragged across, a tab
chosen, the slide reaching its end) comes back as an `input` event on the component's hidden input, which Dioxus
hears; a slider's drag sets its native range input. As Dioxus puts a change on the page a moment after it is made,
the toaster brings up the toasts it sees arrive among its children, and the sweep takes the new page's picture once
its button shows a new `data-turn`, which Rust gives it in the same render as the page's change.

The picture is the stage's markup and the app's style sheets painted as an SVG `foreignObject`, taken again when the
stage changes size, when what lies under the glass changes and when the theme turns; images and anything loaded from
another address are not in it. While the first picture is taken a stage says `data-glass="wait"`, then `ready`.
Without WebGL2, or when the web view refuses the picture as a texture, it says `data-glass="css"` and every component
falls back on CSS (`src/styles/glass.css`): a frosted look, the native range input, the colours of the theme.
WebView2 on Windows 11 draws the glass (checked on 2026-12-09, with WebGL turned off too); WKWebView (macOS) and
WebKitGTK (Linux) may refuse the picture as a texture, in which case the stages stay on CSS; neither was checked.
<!-- @bodyshell:end -->

## Adding a page

1. In `src/app.rs`, add a variant to `Page`, its title and its icon (`title`, `icon`), and put it in `Page::MAIN`
   (top of the pane) or `Page::FOOTER` (foot of the pane).
2. Create `src/pages/my_page.rs` with a `#[component] pub fn MyPage() -> Element` that returns its
   `div { class: "page", … }`, and declare the module in `src/pages/mod.rs`.
3. Add the matching line in `PageBody` (`src/app.rs`).
4. Add the French of the page's texts to `locales/fr.toml`.

To show another page from a button, call `app::go(Page::…)`. For a saved setting, add a field to `Settings`
(`src/settings.rs`) and change it with `settings::update(|s| …)`; a component that reads `SETTINGS` is drawn again
when it changes.

## Renaming the application

| What | Where |
|---|---|
| Name of the package and of the executable | `Cargo.toml`: `name`, `[[bin]] name`, `description` |
| Name shown, letter of the mark, identifier | `src/main.rs`: `APP_NAME`, `APP_INITIAL`, `APP_ID` |
| Settings folder | `src/settings.rs`: `APP_DIR`, and the `BODYSHELL_CONFIG_DIR` variable |
| Name Windows shows (Task Manager, Open with) | `bodyshell.rc`: `FileDescription`, `ProductName`, `OriginalFilename`, `InternalName` |
| Resource file | rename `bodyshell.rc` and update its name in `build.rs` |
| Icon | replace `assets/bodyshell.ico` (and its name in `src/main.rs`, `build.rs` and the `.rc` file if you rename it) |
| Version | `Cargo.toml`: `version` (shown in the About page and written in the `.exe`) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell-dioxus` and `BODYSHELL_` (whatever the case) finds these places, besides the name shown.
create-bodyshell does it for a new app: the package, the executable, the settings folder, the variable, the name
shown, the letter of the mark and the identifier (`--id`, else `com.example.<name>`) take the app's name.

## Differences from the Vue template

- The tokens, the cards, the buttons and the frosted overlay are the Vue template's; the overlay's media (images and
  videos chosen in a dialog, blend modes) is replaced by one misty picture drawn in CSS, with an on/off switch and a
  strength.
- The window is a Dioxus desktop window, not Tauri: the title bar calls the window directly (move, minimize, maximize,
  close), and there is no browser build.
- The accent colour can be chosen; the Vue template keeps its own.
- English is the default rather than the system's language, as in the Rust templates.

## Third-party licences

The template is under the MIT licence (`LICENSE`). The components it uses keep their licence: Dioxus and wry (MIT or
Apache-2.0), tao (Apache-2.0, whose text is in `LICENSE-APACHE-2.0.txt`), Lucide's icons (ISC), windows-rs (MIT or
Apache-2.0), tokio (MIT). The details are in `THIRD_PARTY_NOTICES.md`, to ship with what you distribute.
<!-- @bodyshell:if glass -->

The liquid glass ports the liquid-glass kit and Glass HQ's liquid-glass (MIT), and its sweep Distortion Waves by
Jakub Antalik (MIT); their notices are in `THIRD_PARTY_NOTICES.md` too.
<!-- @bodyshell:end -->
