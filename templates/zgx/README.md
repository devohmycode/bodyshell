# Bodyshell

A desktop app on zgx (https://zgx.zeron.sh) with its interface written in Luau, taken from the zgx interface of
**Zeron** (MIT, Wing): its design system (`zeron-dark` and `zeron-light` themes, Geist fonts, Solar icons), its title
bar, its frosted glass window and its appearance settings, in English and French. Made with
[create-bodyshell](https://github.com/devohmycode/bodyshell), template `zgx`.

Zeron's engine, account, sync, plugins and mobile apps are not part of it: what is left is a window, a Rust host of
about 900 lines and an interface written in Luau.

## Getting started

Right-click a page in the sidebar to open it, toggle the sidebar or go to Appearance. The menu also opens from the keyboard with Shift+F10.

You need stable Rust (edition 2024, so 1.85 or newer), git (cargo downloads zgx from GitHub, at the commit pinned in
`Cargo.toml`) and, on Windows, the Visual Studio C++ build tools
(`winget install Microsoft.VisualStudio.2022.BuildTools`, workload "Desktop development with C++"): Luau and the
mimalloc allocator are compiled from source.

```powershell
cargo run                 # starts the app; the console shows script errors and warnings
cargo run --release       # optimized build, no console
cargo run -- --inspect    # serves zgx's devtools (`zgx inspect`)
cargo build --release     # builds target\release\bodyshell.exe
```

The first build downloads and compiles zgx (several minutes); later ones take seconds. After that, most of the work
compiles nothing: **save a file under `ui\` while the app runs and the window reloads at once**, keeping its state.

To ship the app, copy the `ui` folder next to the executable (`bodyshell.exe` and `ui\app.luau` in the same folder;
`Contents/Resources/ui` in a macOS bundle). The fonts are inside the executable. With no `ui` folder next to it, the
executable reads the one in the source folder.

| Variable | Effect |
| --- | --- |
| `BODYSHELL_UI` | Reads the scripts from this folder instead of `ui` |
| `ZGX_CHECK=1` | Type-checks the Luau code on every reload (needs `luau-lsp`) |

The template targets Windows 11, where it was built and run (Rust 1.100, Visual Studio 2022 build tools), and keeps
what Zeron has for macOS and Linux. CI compiles it on macOS too (`cargo check`); it was not run there, nor on Linux.

In a debug build (`cargo run`), zgx checks the design on every load and shows a "zgx lint: 5 findings" strip at the
bottom of the window. These five notes come from the design system as Zeron publishes it (three `ui.show` in
`ui/ds/settings.luau`, two optional tokens in `ui/ds/material.luau`) and do not get in the way. The console has the
details.

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack zgx --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | window and title bar, sidebar, home, appearance and about pages, Zeron's design system (`ui/ds`), Geist fonts, English and French (always there) |
| `gallery` | one page per component of the design system, 23 pages in four groups, with live examples |

A module left out can be added later, from the project folder. The command regenerates the template with and
without the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## What is inside

| Part | Where |
| --- | --- |
| Rust host: window, fonts, actions the scripts call | `src/main.rs` |
| The installed fonts (for the font pickers) | `src/fonts.rs` |
| Windows' "Transparency effects" setting | `src/transparency.rs` |
| Context menu of the text fields | `src/editor_menu.rs` |
| Interface entry: collapsible and resizable sidebar, page card, title bar, router | `ui/app.luau` |
| The pages and their groups | `ui/shell/pages.luau` |
| Light or dark mode and language (the app's own settings) | `ui/shell/prefs.luau` |
| The page shown, remembered | `ui/shell/nav.luau` |
| Pages: Home, Appearance, About | `ui/pages/` |
| Zeron's design system (82 Luau files) | `ui/ds/` |
| Themes: colour, type, spacing, radius and shadow tokens | `ui/ds/themes/zeron-dark.json`, `zeron-light.json`, `ui/ds/tokens.luau` |
| The app's own palette (optional) | `ui/theme.luau` |
| Interface text, in English and French | `ui/locales/en.json`, `fr.json` |
| Geist and Geist Mono fonts | `fonts/` |
| Windows executable icon | `build.rs`, `assets/bodyshell.rc`, `assets/bodyshell.ico` |

<!-- @bodyshell:if gallery -->
The component gallery is one page per component in `ui/pages/` (`buttons.luau`, `text_field.luau`, `overlays.luau`…),
with `ui/pages/kit.luau` for what they share; `ui/shell/pages.luau` lists them in four groups.
<!-- @bodyshell:end -->

### Stack

| Part | Version | Role |
| --- | --- | --- |
| Rust | edition 2024 | Host: window, fonts, actions |
| zgx, zgx-desktop, zgx-script | commit `b9e744d` (pinned) | Interface engine: rendering, window, running Luau scripts, live reload |
| Luau | from zgx | The interface's language (`ui/`) |
| Zeron's design system | from `apps/zgx/ui/ds` | Components, themes, motion |
| Geist, Geist Mono | bundled | Interface and code fonts |
| Solar Icons (Linear) | bundled in `ui/ds/icon_svgs.luau` | Icons |
| fontdb, ttf-parser | 0.23, 0.25 | The installed fonts |
| open | 5 | Opening links in the browser |
| windows-sys (Windows) | 0.61 | Transparency setting, the screen's work area |
| embed-resource | 3 | The icon in the `.exe` |

zgx is pinned by commit: to update it, change every `rev` in `Cargo.toml` together, those of `[patch.crates-io]`
included.

## Theme

`docs/tokens.md` lists every colour of the two themes with its light and dark values, its line and the texts that must
stay readable on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after
a change. The colours `zeron-light` takes from zgx's own light theme are not in the files, so they are not listed.

Three layers, as in Zeron: the theme holds every value (`ui/ds/themes/*.json` and `ui/ds/tokens.luau`), the
components turn them into styles, and the design check (`ui.theme.strict("warn")` in `ui/app.luau`) reports in the
console any screen that hard-codes a colour or a spacing. A token is written `"$name"` in a style, for example
`bg = "$surface.raised"`.

| Token | Dark (`zeron-dark`) | Light (`zeron-light`) | Use |
| --- | --- | --- | --- |
| `background` | `#0b0b0d` at 80 % | `#f5f5f7` at 72 % | Tint over the window's blur |
| `zeron.window` | `#0e0e10` | `#f6f6f7` | Background of the opaque window |
| `surface.raised` | white at 6 % | white at 78 % | Cards |
| `surface.sunken` | black at 76 % | black at 5 % | Hollows (fields, tracks) |
| `surface.overlay` | `#1b1b1e` at 88 % | `#fcfcfd` at 90 % | Menus, floating panels |
| `text.primary` | `#ededef` | `#1b1b1d` | Main text |
| `text.secondary` / `text.tertiary` | 60 % / 42 % of the text | 64 % / 45 % of the text | Secondary text |
| `border` / `border.subtle` / `border.strong` | white at 7 % / 4 % / 18 % | black at 14 % / 9 % / 18 % | Outlines and separators |
| `accent` | `#9277b0` | `#7a55c4` | The theme's accent (violet) |
| `accent.text` | `#0b0b0c` | `#ffffff` | Text on the accent (5.1:1 and 5.4:1) |
| `hover` / `pressed` | white at 5 % / 9 % | black at 4 % / 7 % | Hover and press |
| `focus.ring` | accent at 60 % | accent at 60 % | Focus ring |
| `shadow.sm` / `md` / `lg` | black at 35 % / 40 % / 50 % | black at 6 % / 8 % / 12 % | Shadows (1, 4 and 12 px offsets) |

| Token | Value | Use |
| --- | --- | --- |
| `font.sans` / `font.mono` | Geist / Geist Mono | Fonts |
| `font.size.xs` to `xxl` | 11, 12, 13, 15, 20, 28 | Text sizes (13 for body text) |
| `font.line.xs` to `xxl` | 14, 16, 18, 20, 26, 34 | Line heights |
| `space.1` to `space.8` | 4, 8, 12, 16, 24, 32, 48, 64 | Spacing |
| `radius.sm` / `md` / `lg` / `xl` | 4, 6, 8, 12 | Corner radii |
| `control.height` | 32 | Control height |
| `zeron.inset.gap` / `zeron.inset.radius` | 4 / `radius.xl` | Page card: gap to the window, radius |

The `zeron.*` tokens (several hundred: glass, islands, menus, settings, states) are declared in `ui/ds/tokens.luau`
from the tokens above.

To give the app your own colours without touching the themes, return a palette from `ui/theme.luau` (a dozen colours
per mode; a commented example is there). Every surface, border and ink is derived from it, and inks that would read
poorly are corrected to keep the contrast.

## Appearance settings

They are all on the **Appearance** page, apply at once and are remembered by `ui.persist`: zgx saves them in the
app's data folder, under the `bodyshell` identifier (`APP_ID` in `src/main.rs`). On Windows that is
`%APPDATA%\bodyshell\script-state\app.luau\`, one JSON file per setting, written only when its value differs from the
default. Deleting that folder resets these settings.

| Setting | State (key) | Values | Default |
| --- | --- | --- | --- |
| Mode | `prefs.scheme` (`scheme`) | `system`, `light`, `dark` | `system` |
| Accent colour | `ds.look.accent` (`accent`) | `default` (the theme's), `zeron`, `orange`, `amber`, `green`, `cyan`, `blue`, `pink` | `default` |
| Frosted glass | `ds.material.frosted` (`frosted`) | on (the desktop shows through), off (opaque window) | on |
| Accent throughout | `ds.look.accented` (`accent_throughout`) | on, off | on |
| Reduce motion | `ds.motion.reduce` (`motion_reduce`) | on, off; always on when the system asks for it | off |
| Interface font | `ds.look.interface_font` (`interface_font`) | empty (Geist) or an installed font | empty |
| Text size | `ds.look.text_size` (`text_size`) | 12, 13, 14, 15, 16 points | 13 |
| Code font | `ds.look.code_font` (`code_font`) | empty (Geist Mono) or an installed monospaced font | empty |
| Language | `prefs.language` (`language`) | `system`, `en`, `fr` | `system` |
| Sidebar collapsed, width | `sidebar_collapsed`, `sidebar_w` | the title bar's button or Ctrl+B; the edge to drag | expanded, 220 |

Good to know:

- The window applies the accent, the text size and the fonts on top of the theme
  (`theme = ds.look.window_theme()` on the root of `ui/app.luau`): everything that uses the tokens follows.
- Frosted glass turns itself off when Windows has its "Transparency effects" off (`src/transparency.rs`) or when
  macOS asks to reduce transparency.
- The title bar also holds two shortcuts: switch between light and dark, and open Appearance (Ctrl+,).
- Every movement goes through `ds.motion` (`motion.tween`, `motion.params`, `motion.column`): with reduced motion,
  moves land at once and fades stay short.

## Translations

The interface speaks English and French. Appearance › Language picks one, or "System" to follow the computer's
preferred language (English, the source language, when there is no file for it).

- The messages are `ui/locales/en.json` and `ui/locales/fr.json`, nested by area: `app.*` for the app's pages, `ds.*`
  for the design system, `common.*` for shared words, `time.*` for dates and durations.
- In Luau, `ui.t("app.home.title")` gives a message that follows the language as soon as it changes. A value goes in
  braces in the message and in a table in the call (`ui.t("app.appearance.pt", { n = 13 })` for `"{n} pt"`); plurals
  and numbers follow each language's own rules.
- The host loads the files itself before any script runs (`src/main.rs`), so `ui.t` works from the first load.
- `node scripts/check-messages.mjs` checks that `en.json` and `fr.json` hold the same messages with the same values,
  and that every message a script reads with `ui.t("…")` exists; `npx create-bodyshell verify` runs it after
  `cargo check`.
- To add a language, copy `fr.json` to, say, `de.json` (named by BCP 47), translate it, and list it in
  `prefs.LANGUAGES` (`ui/shell/prefs.luau`) with its name in `language.de` in every file.
<!-- @bodyshell:if gallery -->
- The gallery follows the language too, titles, descriptions and sample content alike (`gallery.*` in both files).
  What is the same in every language stays as it is: people's, branch and file names, shortcuts, code. A field's
  prefilled text is read once, in the language the app opened in, as text a person typed would be.
<!-- @bodyshell:end -->

## Components

`local ds = require("@ds")` gives every component. `ui/ds/components.luau` gathers the base of the design system
and the 24 base components alone (below), which `ui/ds/init.luau` adds the others to.

| Family | Components |
| --- | --- |
| Text | `Text` (styles `display`, `title`, `heading`, `body`, `caption`, `label`, `mono`), `SectionTitle`, `Hint`, `FadeText`, `RollText`, `Kbd`, `Link` |
| Actions | `Button`, `IconButton`, `ToggleButton`, `SplitButton`, `Toolbar` |
| Input | `TextField`, `TextArea`, `SearchField`, `Checkbox`, `RadioGroup`, `Switch`, `Segmented`, `Select`, `Dropdown`, `Slider`, `NumberStepper`, `List` |
| Surfaces | `Surface` (`plain`, `raised`, `sunken`, `overlay`), `Glass`, `Separator` (or `Divider`), `Collapsible`, `Tabs`, `Table`, `Tile` |
| Menus and panels | `Menu`, `ContextMenu`, `Tooltip`, `HoverCard`, `Dialog`, `ConfirmDialog`, `Sheet` |
| Feedback | `toast`, `Callout`, `Banner`, `EmptyState`, `Skeleton`, `ProgressBar`, `ProgressRing`, `Status` |
| Labels and people | `Badge`, `Tag`, `Count`, `Dot`, `Avatar`, `AvatarStack`, `Person`, `Timestamp` |
| Settings | `Settings.Page`, `Settings.Section`, `Settings.Group`, `Settings.Row`, `AppearancePicker`, `KeyValue`, `Breadcrumbs` |
| Window | `TitleBar`, `Rail`, `Icon` (131 icons), `look`, `material`, `motion` |

<!-- @bodyshell:if gallery -->
Each one has its live examples in the gallery: Foundations (type, palette), Actions (buttons, icon button, menu,
dropdown), Input (text field, text area, search field, checkbox and radio, select, slider and stepper, switch and
segments, list) and Display (surfaces and card, tabs, table, badges, notices, empty state and progress, collapsible,
separator, dialog, sheet and tooltips, glass).
<!-- @bodyshell:end -->

### The base components

Every windowed template of create-bodyshell offers the same 24 base components under the same names (`button`,
`text-field`, `list`, `table`, `collapsible`…). Here they are the design system's components, declared in
`bodyshell.json`; `npx create-bodyshell list --components` lists them with what each one is, and the name the
design system gives it where it differs (`card` is `Surface`, `alert` is `Callout`, `dropdown-menu` is `Menu`,
`confirm-dialog` is `ConfirmDialog`, `spinner` is a `ProgressRing` without a value). Each has a file of its own in
`ui/ds/`, and its line in `ui/ds/components.luau`.

They are also published one by one, with the base they stand on, for any app on zgx whose interface is Luau: `npx
create-bodyshell add <name> --stack zgx` at its root brings each with its words, English and French (see the
registry's README, "Installing a zgx component", in create-bodyshell's repository).

- `Table` is zgx's data grid (`ui.data_grid`) in the theme's colours: its rows are virtual, its header stays in sight.
- `List`, `Collapsible` and `Separator` are drawn by the design system, as its other controls are. zgx's own
  disclosure is not used: its chevron is read as part of the header's name.
- A tooltip is zgx's own (`View::tooltip`): it shows as the pointer rests on a control, after a short delay, and at
  once as the keyboard focus reaches it (a click's focus shows none); Escape hides it, and so does any other key.
  A tooltip given as a string is read once; words that should follow the language go through `Tooltip` (the design
  system's, `tooltip = Tooltip { ui.t(…) }`), as an icon button's tooltip taken from its `label` message does.

These were checked by hand in the running app, with `zgx inspect`, in both languages and both themes: the list's
arrows, Home, End, typing, Enter, one Tab stop and its choice of one or several; the table's sort from a header,
selection with the mouse, the arrows and Shift, Enter, and its header staying in sight; the collapsible's click, Enter
and Space and its `expanded` state; the tooltips' hover, keyboard focus and Escape.
<!-- @bodyshell:if gallery -->

### Testing the interface

`ui/tests/gallery.test.luau` drives the gallery headless, as a person would: a tooltip shows on keyboard focus and
as the pointer rests, Escape hides it, in English and French; an icon button's tooltip follows a change of language
without its page being built again; every gallery page builds in both languages with all its
words found. zgx's own command line runs it; build it once (it shares the app's build):

```powershell
cargo build -p zgx-script --bin zgx
target\debug\zgx.exe test ui      # target/debug/zgx on macOS and Linux
```

`zgx test ui tooltip` runs only the tests whose names hold `tooltip`. `verify` does not run them: building `zgx`
takes as long as a first build of the app. Leave `ui\tests` out when you copy `ui` to ship the app. The same binary gives `zgx lint ui` (zgx's rules for scripts) and
`zgx inspect`, which drives the app started with `cargo run -- --inspect` (Getting started).
<!-- @bodyshell:end -->

## Adding a page

1. Create `ui/pages/my_page.luau`:

   ```lua
   local ds = require("@ds")

   return {
   	id = "my_page",
   	title = ui.t("app.pages.my_page"),
   	about = "What this page shows.",
   	demo = function()
   		return ui.column {
   			gap = "$space.3",
   			ds.Text { "Hello", style = "heading" },
   			ds.Button { "Click", on_click = function() ds.toast.show { title = "Clicked" } end },
   		}
   	end,
   }
   ```

2. List it in `ui/shell/pages.luau`, in a group of `M.groups` (or in `M.foot`, the rows pinned at the bottom of the
   sidebar):

   ```lua
   page("my_page", function()
   	return require("@pages/my_page")
   end),
   ```

3. Give it a title in both languages: `app.pages.my_page` in `ui/locales/en.json` and `fr.json`.

Save: the page shows in the sidebar without recompiling. A page that fails shows its error in its place, and the rest
of the window carries on. To go to a page from another one: `require("@shell/nav").go("my_page")`.

For a remembered setting, declare `ui.persist("my_key", value)` (see `ui/shell/prefs.luau`). To call Rust from a
script, add an action in `src/main.rs` (`host.action("name", |value| …)`) and call `ui.invoke("name", value)`.

## Renaming the app

`create-bodyshell` already gave the app its name. To change it later:

| What | Where |
| --- | --- |
| Package and executable name | `Cargo.toml`: `name`, `[[bin]] name`; `build.rs`: `&["bodyshell"]` |
| Display name (window title) | `src/main.rs`: `APP_NAME` |
| Identifier (the folder where zgx keeps the settings) | `src/main.rs`: `APP_ID`, and `frame_autosave` (`bodyshell-main`) |
| Environment variable for the scripts folder | `src/main.rs`: `BODYSHELL_UI` |
| Windows resource file and icon | `assets/bodyshell.rc`, `assets/bodyshell.ico`, and their names in `build.rs` |
| Route scheme, command and root identifiers | `ui/app.luau`: `scheme = "bodyshell"`, `bodyshell.toggle_sidebar`, `bodyshell.appearance`, `id = "bodyshell"` |
| Text that shows the name | `ui/locales/en.json` and `fr.json` (`app.home.title`), `ui/pages/about.luau` |
| Version | `Cargo.toml`: `version`, and `VERSION` in `ui/pages/about.luau` |
| Copyright holder | `LICENSE`: add your copyright line, keeping Zeron's |

A case-insensitive search for `bodyshell` in the project finds all of these places.

## Differences from Zeron

- Zeron's engine, sign-in, sessions and conversations, file panel, terminal, plugins, imported themes, wallpaper and
  command palette are not included. Of the design system, the general components are left: Zeron's composer,
  transcript, code editor, git and welcome screens are left out, with the Instrument Serif font only they used.
- The window brings two of Zeron's screens together: the structure of its component workbench (`gallery.luau`:
  sidebar, edge to drag, pages and router) and the look of its main window (title bar, page card, glass). The sidebar
  sits directly on the window, where Zeron's is a card.
- Mode and language are in `ui/shell/prefs.luau`: Zeron keeps the first in its welcome screen and the second in its
  general settings.
- French is added (`ui/locales/fr.json`); Zeron's Simplified Chinese is not included. The language follows the
  computer by default, with English where it has no file.
- "Accent throughout" only touches the "Running" status here: in Zeron it also colours conversation links, search
  matches and inline code.
- The host does not detect the desktop blur under Hyprland (Linux): the glass keeps the theme's tint there.

## Third-party licences

The app is MIT-licensed (`LICENSE`), with Zeron's copyright notice. The components keep their licences: Geist and
Geist Mono fonts (SIL OFL 1.1, `fonts/Geist-OFL.txt`), Solar icons by 480 Design (CC BY 4.0, attribution required:
"Solar Icons by 480 Design"), zgx (MIT) and the Rust libraries (MIT or Apache-2.0). The details are in
`THIRD_PARTY_NOTICES.md`, to ship with your builds.
