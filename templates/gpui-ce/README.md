# Bodyshell

A desktop app in Rust on **GPUI Community Edition** (gpui-ce), the community fork of GPUI, which draws a background
blur **inside the window**, something GPUI alone does not do. It wears its own look, **Graphite**: a window of glass
in neutral greys (near black in the dark, pale grey in the light) where the page rests without a card round it, a
blue accent, smoothed corners (squircles), a one-pixel sheen along the top of panels, and the fonts Instrument Sans
and JetBrains Mono. Menus, lists, the dialog and islands blur what is under them. A library of themes comes built in,
to choose in **Appearance › Theme › Look**: Verre teinté (the petrol and amber glass this template first wore), Vice
City, Nord, Catppuccin, Rosé Pine, Dracula, Gruvbox, Solarized, Tokyo Night, Everforest, Kanagawa, One, Ayu, GitHub,
Night Owl, Nightfox and Oxocarbon.

Nearly everything in the look can be set: in a theme (colours, shapes, fonts, blurs, shadows, titles, sizes,
see [`docs/themes.md`](docs/themes.md)), and over it in **Appearance**. The interface is in English or French, as the
system is or as chosen in **Appearance › General › Language** (see [Languages](#languages)). The person who uses the
app, or an AI agent working for them, can change its look, its navigation pane, its shortcuts and its words without
touching the code (see [Customizations by an AI agent](#customizations-by-an-ai-agent)).
<!-- @bodyshell:if agents -->

A group of **AI agents** pages shows components for driving agents, set on that glass: conversation and composer
(`/`, `@`, `$`), orchestration, comparison and benchmarks, a driven browser, artifacts (HTML pages with attachments,
slides, mock-ups, dashboards, sheets, whiteboards, Markdown, code), providers (identities, quotas, prices) and
plugins. See [AI agents](#ai-agents) and [HTML artifacts](#html-artifacts).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->

The **Components** page shows every base control, and the **Frosted glass** page both glasses over a scene of colours.
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack gpui-ce --profile agent
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `agent` | `core`, `agents` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | window and title bar, foldable navigation pane, command palette, keyboard shortcuts to change, Home, Appearance and About pages, base controls, a library of themes and theme folders, the user layer an AI agent can change with its MCP server and skill, English and French (always there) |
| `agents` | the AI agents pages: conversation and composer, orchestration, comparison, driven browser, HTML artifacts (web view preview, sheets, whiteboards), providers and plugins |
| `gallery` | the Components and Frosted glass pages, which show the controls and the glass |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add agents
```

## Getting started

Ctrl+B folds or opens the pane. Ctrl+1 through Ctrl+9 follow the visible pages in the current layout, including the
footer: they are the keys of the row of digits, whatever the keyboard types with them. On macOS you can also use Command.
**Appearance › Shortcuts** shows every shortcut and changes it: press the new keys, and a key that already does something
is said before it is taken. It also gives a key to a page or to any other action of the app.

<!-- @bodyshell:if agents -->
Under Windows, the shortcuts also work while the keyboard is in a web page, an artifact's or a plugin's. Ctrl+B, Ctrl+I,
Ctrl+U and the keys that write in a text stay the page's.

<!-- @bodyshell:end -->

Ctrl+K, or the magnifier of the title bar, opens the **command palette**: type a few letters to find a page, a tab of
Appearance or an action, then Enter. It understands English and French whatever the language of the interface, does
without accents, knows usual words ("dark mode", "police") and forgives a wrong letter. Before anything is typed, the
pages shown last come first.

You need stable Rust (gpui-ce 0.3 asks for 1.95 at least) and, under Windows, Visual
Studio's C++ build tools (`winget install Microsoft.VisualStudio.2022.BuildTools`, workload "Desktop development with
C++"). Under Windows, gpui-ce compiles its shaders during the build with the system's Direct3D compiler
(`d3dcompiler_47.dll`): nothing else to install.

```powershell
cargo run                 # runs the application (debug)
cargo run --release       # optimized build, no console
cargo test                # unit tests (colours, settings, themes, languages, the user layer…)
cargo build --release     # makes target\release\bodyshell.exe, standalone
```

The first build downloads and compiles about 500 crates under Windows (gpui-ce and its port of GPUI Kit): about 5
minutes on a recent PC. The next ones take a few seconds.

Under Linux you need `libxkbcommon-dev`, `libxkbcommon-x11-dev` and a Vulkan driver; the window is solid there.

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps the settings and themes in this folder (to try without touching yours) |
<!-- @bodyshell:if agents -->
| `BODYSHELL_ARTIFACTS_DIR` | Keeps the artifacts in this folder |
<!-- @bodyshell:end -->
| `BODYSHELL_SAFE_MODE=1` | Starts without the user layer (as `--safe-mode` or Shift held) |
| `BODYSHELL_NO_BACKDROP=1` | A solid window for this run, as on a system without materials |
| `RUST_LOG=debug` | A detailed log in the console (`warn` by default) |
| `GPUI_SOFTWARE_RENDERER=1` | Under Windows, draws with the processor from the start, as the app does by itself when the graphics card cannot open the window |

Good to know:

- Under Windows 11, the blur goes through gpui-ce's DirectX 11 renderer. Under Linux, gpui-ce draws with wgpu: the blur
  of menus, the dialog, islands and text works the same, but the window itself is solid.
- Under Windows, when the graphics card refuses to draw the window (in a virtual machine, or with a failing driver), the
  processor draws it: the app looks the same and costs more to move. When that fails too, a message says why before the
  app closes. A card lost while the window is open does not close the app: the window is drawn again with it, or with
  the processor when it refuses.
- The window is transparent where nothing is painted, but the dark glass (`window_bg`, 78 % in the dark) lets little
  of the desktop show, above all a dark one. The **Window tint** setting (Appearance › Window) lightens it.
- On closing, gpui-ce writes a few window handle errors to the console (`window not found`, `0x80070578`); when a
  debug build starts, `0x887A002D` only says the DirectX debug layer is not installed. None of this hinders the app.

## What is frosted

A glass is a translucent tint laid over a blur of what is under it, with a thin edge, a one-pixel sheen along its top
edge (`theme::sheen`) and a shadow: `theme::glass(panel, p, Glass::Menu)` in `src/theme.rs`.

| Surface | Glass | Dark / light tint | Blur | Where |
|---|---|---|---|---|
| A menu's or a list's panel | `Glass::Menu` | `#0A2B2F` at 25 % / `#EEF7F6` at 55 % | 20 px (`blur_menu`) | `controls::menu_panel` |
| The dialog's card, on the darkened window | `Glass::Menu` | the same | 20 px | `controls::dialog` |
| Island (a bar of controls resting on the page) | `Glass::Island` | `#0C3135` at 75 % / `#EEF7F6` at 60 % | 24 px (`blur_island`) | `controls::island` |

The **Appearance › Window › Frosted glass** setting (`glass` in `settings.toml`) makes them opaque: the background
becomes `card_bg` and nothing is blurred. A blur of the content itself (masked text, for instance) is `.blur(px(5.))`.
<!-- @bodyshell:if gallery -->
The **Frosted glass** page shows both glasses over a scene of colours, beside the same tint without blur, and keeps an
island the page scrolls under.
<!-- @bodyshell:end -->

The blur is worked out at each frame from what is already drawn under the panel: nothing is frozen, what scrolls under
an island is blurred as it goes. Under Windows it is worked out only where the glass shows: gpui-ce blurs the whole
window once for each glass, which `vendor/gpui_ce_windows` changes.

## gpui-ce: what to know

- `gpui-ce` 0.3.0 is the version published on crates.io (October 2026); its repository is at 0.4. It calls itself
  "largely compatible" with GPUI and drifts from it little by little.
- `gpui_ce_kit` 0.3.0 is the port of GPUI Kit by the gpui-ce organization (repository `gpui-ce/gpui-component`). It
  matches an older GPUI Kit than the one published for GPUI (0.12). `Cargo.toml` renames it `gpui-kit`, so the code keeps its
  `gpui_kit::…` paths.
- The exact versions are in `Cargo.lock`. Moving to a newer gpui-ce may need touch-ups.
- `vendor/gpui_ce_windows` is the Windows platform of gpui-ce 0.3.0 with four changes (`THIRD_PARTY_NOTICES.md` says
  which), and `[patch.crates-io]` in `Cargo.toml` puts it in the place of the published one. To move to another
  version, make the four changes again in its `gpui_ce_windows`, or take out the folder and the patch.
- Under Windows, GPUI Kit's `TitleBar` moves the window itself as soon as the pointer moves one pixel after a press,
  even on its buttons: a click on the close box moved the window instead of closing it (the box stayed red), and the
  double click never reached the system. `src/chrome.rs` draws the bar without that move and lets the system do it
  (moving, snapping to edges, snap layouts on the maximize button).

Coming from GPUI: `deferred(…).with_priority(n)` is `deferred(…).priority(n)`; `Hsla` is the `palette` crate's
(`hue`, `saturation`, `lightness`, `alpha`; `rgb_to_hsla(rgb(c))`); `WindowOptions` has one background field per system
(`windows_window_background`…, see `theme::with_window_material`).

## What the app holds

| Part | Where |
|---|---|
| Entry point, window options, application name | `src/main.rs` |
| Window: foldable pane, page resting on the glass | `src/app.rs` |
| Title bar (drawn under Windows, GPUI Kit's elsewhere) and the window's menu | `src/chrome.rs` |
| Pages Home, Appearance, About | `src/pages/` |
| The command palette: what it finds, and the words that lead to it | `src/command_palette.rs` |
| Graphite palette, style (corners, smoothing, blurs, shadows, titles, sizes, fonts), glasses | `src/theme.rs` |
| Contrasts a palette must have, a theme's faint colours raised to them | `src/legible.rs` |
| Base controls: the 24 base components and six more | `src/controls.rs`, `src/controls/` |
| Agent components' hues and states (also used by the base pages) | `src/ai/look.rs` |
| Built-in fonts (Instrument Sans, JetBrains Mono, Geist, Barlow, Barlow Condensed) | `src/fonts.rs`, `assets/fonts/` |
| Languages: English texts in the code, their French | `src/i18n.rs`, `locales/fr.toml` |
| Settings and persistence (`settings.toml`) | `src/settings.rs` |
| The library of themes and the theme folders (`theme.toml`) | `src/themes.rs`, `assets/themes/`, `docs/themes.md` |
| User layer an AI agent can change (tokens, layout, shortcuts, words), its journal and its MCP server | `src/custom/`, `docs/customization.md` |
| The skill that teaches an agent to change the app | `skills/bodyshell-customize/` |
| The chosen accent colour | `src/accent.rs` |
| What depends on the system: materials, animations, dark frame | `src/platform.rs` |
| Icon, name and publisher in the Windows executable, its libraries taken from Windows' own folder | `build.rs`, `bodyshell.rc`, `assets/bodyshell.ico` |
| The installer for Windows: the script that makes it, its pages and what it installs | `installer/build.ps1`, `installer/setup.nsi` |
| Static linking of the C runtime under Windows | `.cargo/config.toml` |
| gpui-ce's Windows platform with four changes: the blur worked out where it shows, a web view above the scene, the processor when the graphics card refuses to draw, the keys pressed while a web view is made | `vendor/gpui_ce_windows` |
<!-- @bodyshell:if agents -->

The `agents` module adds:

| Part | Where |
|---|---|
| Agent components: providers, quotas, Markdown, messages, composer, its frost | `src/ai/`, `assets/frost/` |
| AI agents pages and their demonstration state | `src/pages/agents.rs` (state), `chat.rs`, `orchestration.rs`, `compare.rs`, `browser.rs`, `providers.rs`, `plugins.rs` |
| Artifacts: gallery, editor, web preview, storage on disk | `src/artifacts/` (model, storage, preview, state), `src/pages/artifacts.rs` and `src/pages/artifacts/` (gallery, editor) |
| Providers' marks (Lobe Icons) | `assets/providers/` |
| Plugins an agent writes: format, permissions, policy, lock (`custom/plugins.rs`), the MCP tools (`custom/mcp/plugin_tools.rs`), the requests to the running app (`custom/rpc.rs`) | `src/custom/` |
| Plugins running in the app: their web views, their bridge, the consent dialog, the App plugins tab | `src/plugins/` (`mod.rs`, `webpane.rs`, `bridge.js`, `page.rs`) |
| Three sample plugins and a hostile one that tries to leave its box | `examples/plugins/` |
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->

The `gallery` module adds the pages Components and Frosted glass (`src/pages/components.rs`, `src/pages/glass.rs`).
<!-- @bodyshell:end -->

## Stack

| Part | Version | Role |
|---|---|---|
| Rust | 2024 edition | Language |
| gpui-ce | 0.3.0 | Rendering, window, background blur and content blur |
| gpui_ce_kit (renamed `gpui-kit`) | 0.3.0 | gpui-ce and its GPUI Kit together: text field, tooltip, scroll bar, title bar, Lucide icons |
| Instrument Sans | built in | The interface's font |
| JetBrains Mono | built in | Code, paths, figures |
| windows, windows-registry | 0.62, 0.6 | Dark frame (DWM), animations setting, build number |
| serde, toml | 1, 0.9 | The `settings.toml` and `theme.toml` files, the French catalogue |
| serde_json | 1 | The user layer's JSON files, its journal, the MCP server's messages |
| dirs | 6 | The user's configuration folder |
| embed-resource | 3 | Icon and version information in the `.exe` |
<!-- @bodyshell:if agents -->

The `agents` module adds:

| Part | Version | Role |
|---|---|---|
| gpui_ce_components_webview, lb-wry | 0.3.0, 0.53 | The HTML artifacts' preview in the system's web view (Windows and macOS) |
| webview2-com | 0.38 | The preview's picture under Windows (`CapturePreview`) |
| image | 0.25 | The artifacts' tiles and frozen pictures (PNG) |
| tree-sitter grammars (gpui_ce_kit features) | | The code editor's colours |
| sha2 | 0.10 | The plugins' file hashes in `bodyshell.lock.json` |
| base64 | 0.22 | Pictures of a plugin's preview and files a plugin is handed, as text |
<!-- @bodyshell:end -->

## Theme

`docs/tokens.md` lists every colour of the light and dark palettes with its line, the texts that must stay readable on
it, the edges that must be seen and the inks of the badges; `tokens.json` holds the same for tools, and
`npx create-bodyshell verify` checks those contrasts after a change. The accent and the colours of a theme folder or of
the user layer are set at run time, so they are not among them.

The built-in look is called **Graphite**. The palette is a `Palette` structure (`src/theme.rs`) worked out at each
frame by `Palette::for_window`: the chosen theme (or the system's), the colours of the look chosen in **Appearance ›
Theme › Look** over it, the window made opaque (`window_opaque`) when nothing shows through, and last the opacity of
`window_bg` chosen in **Window tint**.

| Token | Dark | Light | Use |
|---|---|---|---|
| `window_bg` | `#141416` at 78 % (solid: `#161618`) | `#F2F2F4` at 72 % (solid: `#F3F3F5`) | The window's glass, laid on the material |
| `content_bg` | transparent | transparent | The page's background (and its card's, if the style wants one) |
| `tile_bg` | white at 6 % | white at 55 % | Cards resting on the page |
| `card_bg` | `#1E1E21` | `#FAFAFB` | Opaque background of menus and the dialog, frosted glass off |
| `menu_tint` / `island_tint` | `#1C1C1F` at 25 % / `#1E1E21` at 75 % | `#F7F7F8` at 55 % / 60 % | The two glasses' tints |
| `scrim` / `shadow` / `island_shadow` | black at 40 % / 40 % / 40 % | black at 20 % / 16 % / 12 % | The veil under the dialog, the panels' and islands' shadows |
| `border` / `divider` | white at 12 % / 7 % | black at 12 % / 8 % | Edges and separators; the groove of a slider or a gauge |
| `text` | `#EDEDEF` | `#1B1B1F` | Main text |
| `text_secondary` / `text_tertiary` | text at 68 % / 54 % | text at 74 % / 62 % | Secondary texts |
| `accent` | `#6EA8FE` (blue) | `#2563EB` (deeper blue) | Selection, switches, the open page's row |
| `accent_text` | dark ink or white, by the accent (`theme::ink_on`) | | Text on the accent |
| `primary_bg` / `primary_text` | the accent and its ink | the accent and its ink | Main button |
| `secondary_bg` / `secondary_hover` | white at 8 % / 13 % | black at 6 % / 10 % | Standard button |
| `field_bg` / `field_edge` | black at 32 % / white at 45 % | white at 60 % / black at 53 % | Fields, lists, check boxes and round options |
| `switch_track` | white at 38 % | black at 43 % | The track of a switch that is off |
| `hover` / `pressed` / `selection` | white at 6 % / 10 %, accent at 15 % | black at 5 % / 9 %, accent at 12 % | Hover, press, chosen row |
| `danger` / `info` | `#FF8F7A` / `#6CC3F0` | `#A63A2A` / `#1A619F` | Tones of alerts, toasts and badges |
| `success` / `warning` | `#6FD39B` / `#F2C14E` | `#1B6B45` / `#825300` | The same, for what went well and what needs care |

The black (OLED) theme starts from the dark one with a solid `#000000` window and stronger edges. An accent chosen in
Appearance replaces the blue everywhere, main button included, with the ink that reads on it, and a theme of the
library does not lay its own accent over it.

### The library of themes

**Appearance › Theme › Look** offers Graphite and the themes built into the app, each a `theme.toml` of `assets/themes/`
listed in `themes::BUILT_IN`: **Verre teinté** (the petrol and amber glass, the template's first look), **Vice City**
(sunset 3-stop GPU gradient, translucent plum glass, neon pink accent, Barlow & Barlow Condensed display titles), **Nord**, **Catppuccin** (Mocha and Latte), **Rosé
Pine** (main and Dawn), **Dracula** (and Alucard), **Gruvbox**, **Solarized**, **Tokyo Night** (Night and Day),
**Everforest**, **Kanagawa** (Wave and Lotus), **One** (One Dark and One Light), **Ayu**, **GitHub**, **Night
Owl** (and Light Owl), **Nightfox** (and Dayfox) and **Oxocarbon**. Each keeps its palette, but a colour whose contrast fell short of
4.5:1 for text, or 3:1 for the accent, is moved in lightness until it reaches it. When a theme is worn, its texts,
edges and tones that are still too faint on the window or on a card are raised (`src/legible.rs`,
[`docs/themes.md`](docs/themes.md#faint-colours-are-raised)). A theme lays its colours over Graphite's and may change
its style; the user's theme folders follow them in the list, and a folder named as a theme of the library takes its
place, to change it without building the app again. To add a theme to the library, put its `theme.toml` in
`assets/themes/` and its line in `themes::BUILT_IN`; the test `every_theme_of_the_library_is_read_whole` checks every
key and colour.

The shapes, fonts and details are the **style** (`theme::Style`, read through `theme::style()`): corners (16, 10 and
22 px, smoothing 0.6), sheen, page on the glass or in a card, the blurs (20 and 24 px) and shadows of the two glasses,
the page titles (30 px, weight 700, letter spacing -0.45), the heights of rows (28 px) and of the title bar (40 px),
the pane's width (224 px), the page margins (32 px), how the pane marks the open page and how the "Accent" button
is filled, and the fonts. A theme folder changes any of them in its `[style]` table, and the user over it in
Appearance: [`docs/themes.md`](docs/themes.md) lists every key with its range.

The fonts are built into the executable (`src/fonts.rs`). Body text is 13 px (`text_sm`), with 1 rem at 14.86 px
(`settings::BASE_REM`); sizes and spacings in rem follow the "Text size" setting.

## Appearance settings

All are on the **Appearance** page, apply at once and are kept in `settings.toml` (`%APPDATA%\bodyshell-gpui-ce` under
Windows, `~/.config/bodyshell-gpui-ce` under Linux, `~/Library/Application Support/bodyshell-gpui-ce` under macOS).

The page has five tabs: **Theme**, **Window**, **Text**, **Shortcuts** and **General**. The shapes, the layout and the
palette's colours are in **Theme**, folded under **Fine settings**. The shortcuts are kept in the
[user layer](#customizations-by-an-ai-agent), not in `settings.toml`.

| Setting | Key | Values | Default |
|---|---|---|---|
| Language | `language` | `en`, `fr` | the system's when it is one of them, else `en` |
| App theme | `theme` | `system`, `light`, `dark`, `black` (pure black, OLED) | `system` |
| Accent colour | `accent_color` | empty (the look's own: Graphite's blue, or the theme's) or `#RRGGBB`; 7 suggested colours and a free field | empty |
| Window material | `backdrop` | `acrylic`, `mica`, `micaalt`, `solid` | `acrylic` |
| Window tint | `window_tint` | absent (the theme's: 78 % in the dark, 72 % in the light) or 60 to 100 (percent; less counts as 60) | absent |
| Frosted glass | `glass` | `true`, `false` | `true` |
| Glass cards | `card_glass` | `true` (the cards on the page blur what is under them, with the islands' blur), `false` | `false` |
| Animations | `animations` | `system` (follows Windows' setting), `on`, `off` | `system` |
| Font | `font` | absent (Instrument Sans, or the theme folder's) or an installed font | absent |
| Text size | `font_scale` | 75 to 175 (percent; slider in px from 11 to 22 px, 13 px = 100 %) | 100 |
| Look | `theme_folder` | empty (Graphite), the name of a theme of the library or of a folder of `themes` | empty |
| Shapes, layout, page titles, code font | `[style]` table | the keys of a theme's `[style]` (`radius`, `smoothing`, `sheen`, `blur_menu`, `row_height`, `sidebar_width`, `title_size`, `mono`…), over the theme | empty |
| Navigation pane folded | `sidebar_collapsed` | `true`, `false` (title bar button) | `false` |
<!-- @bodyshell:if agents -->
| Providers' colours | `provider_colors` | `true` (each mark in its colour), `false` (in the text's ink); Providers page | `true` |
| Frost on the prompt input | `prompt_frost` | `true` (ice grows from the corners of the composer, behind its text), `false`; Appearance page | `false` |
| Public libraries for artifacts | `artifact_cdns` | `true`, `false`; the gallery's settings | `true` |
| Display time of notifications | `toast_seconds` | 1 to 30 (seconds); an error, or a text too long to be shown whole, stays until it is closed, and one with a button at least 10 s | 5 |
| Keep notifications on screen | `toasts_stay` | `true` (each stays until it is closed), `false` | `false` |
<!-- @bodyshell:end -->

Good to know:

- Materials need Windows 11 22H2 (build 22621) or later. Below, and under Linux, the window is solid and the setting
  is greyed out. Under macOS, the system's blur stands for the three materials.
- Frosted glass does not depend on the window's material: it blurs what the application drew.
- Acrylic blurs what is behind the window (other windows, the desktop) and follows its moves; Mica and Mica Alt
  render an opaque, desktop-anchored blurred copy of the active Windows wallpaper (`src/mica.rs`) underneath the
  theme's tint veil, working around `gpui_ce_windows`'s `WS_EX_NOREDIRECTIONBITMAP` limitation with
  `DWMWA_SYSTEMBACKDROP_TYPE`. Under an 80 % tint the difference is subtle: lower the tint to compare them.
- The window tint is the opacity of the veil laid on the material: the lower, the more the desktop (Acrylic) or the
  wallpaper (Mica) shows through, and the less the text contrasts: 60 % is the least. Only the opacity changes: the
  colour stays the theme's or the theme folder's. The slider is greyed out when nothing shows through (black theme,
  Solid material, a system without materials); the button beside it gives back the theme's tint.
- Each style control (corners, blurs, sizes, titles, fonts…) has a button back to the theme's value; "Restore the
  default appearance" asks first, then clears them all and keeps the language and the folded pane.
- The sun or moon button of the title bar switches between the dark and light themes.
- The black theme is always solid: nothing may show through on an OLED screen.

## Languages

The interface is written in English in the code and shows in the language chosen in **Appearance › General › Language**.
Until one is chosen, it is the first of the system's languages that the app has, English or French, else English: those
of Windows' own interface, or `LC_ALL`, `LC_MESSAGES` or `LANG` elsewhere (macOS gives none of them to an app opened
from the Finder: it starts in English). `src/i18n.rs` holds it all:

- A text shown goes through `tr("Open the folder")`, or `tr_with("Version {n} of {total}", &[("n", &n), ("total",
  &total)])` when it holds values. A text kept in a `const` is marked `tr_key("…")` where it is written and translated
  with `tr` where it is shown.
- `locales/fr.toml` gives the French of each text, keyed by the English one (`"Open the folder" = "Ouvrir le
  dossier"`). It is built into the executable; a text missing from it shows in English.
- `cargo test` checks that every text of the code has its French, that the catalogue holds no text the code no
  longer has, and that each translation keeps the same `{values}`.
- Numbers, money and percentages follow the language: `i18n::decimal` (`12.5`, `12,5`), `i18n::money` (`$0.281`,
  `0,281 $`), `i18n::percent` (`86%`, `86 %`).
<!-- @bodyshell:if agents -->
- Long texts (the artifacts' starting pages, the example documents) are written whole in each language and chosen
  with `i18n::localized(en, fr)`: `src/artifacts/starters/*.html` in English, `starters/fr/*.html` in French. The
  pages' scripts (`src/artifacts/runtime/*.js`) speak the page's own language (`<html lang="…">`), so a page keeps
  its words when it is downloaded or opened in a browser.
<!-- @bodyshell:end -->
- The settings take the language at once, the fields' hints included.

To add a language: a variant in `Lang` and its name in `Lang::ALL`, its catalogue beside `fr.toml` in
`Lang::catalogue`, and its numbers in `decimal` and `money`.
<!-- @bodyshell:if agents -->
For the artifacts, also its long texts wherever `localized` is called and its words in the runtime scripts (their
`T(en, fr)`).
<!-- @bodyshell:end -->

## Customizations by an AI agent

The person, or an AI agent working for them, can change the app without touching its code: its look (as design tokens),
its navigation pane, its keyboard shortcuts and its words in English and French.
<!-- @bodyshell:if agents -->
It can also extend it with plugins.
<!-- @bodyshell:end -->
These changes live in a **user layer**, plain files in `<settings folder>/custom/`, which the app reads at start and
again within a second of a change.
`docs/customization.md` describes it all.

- **The agent connects through the app's own MCP server**: the executable started with `--mcp` (stdio, nothing
  listens otherwise). For Claude Code: `claude mcp add bodyshell -- "C:\path\to\bodyshell.exe" --mcp`. It speaks MCP
  2026-07-28 and the versions before it. Its tools describe what can change (`ui_describe`, `ui_guide`) and change it
  (`theme_patch`, `layout_patch`, `labels_patch`, `keybindings_set`, `settings_set`, `history_undo` ...).
- **Every change is validated and journaled.** A token out of its bounds, a page hidden that cannot be, a text renamed in
  one language only or unreadable text is refused. Each change is kept in `custom/.history/` with the files as they were,
  and can be undone, even after other changes, place by place.
- **The person keeps the last word.** An agent's change shows on an island with **Keep** and **Undo**; one that came with
  warnings undoes itself after 15 seconds unless kept. **Appearance › General › Customizations** lists the history,
  undoes and redoes, opens the folder and turns the safe mode on.
- **Safe mode**: Shift held at start (Windows), `--safe-mode`, or a start that did not finish turns the layer off for
  the run.
<!-- @bodyshell:if agents -->
- **Plugins written by the agent.** A plugin is a folder of text files (a manifest, its words in English and French,
  HTML, JavaScript, CSS) that adds pages to the navigation pane, commands with their keys, and tools the agent then calls
  through the server (`<plugin>__<tool>`). Each page runs in the system's web view in a box of its own: its own origin,
  a content security policy built from its permissions, no file, no host it did not name, no way to navigate away, and
  `window.bodyshell` as its only way out. The agent drafts, previews (`plugin_preview` gives back the console and a
  picture) and installs it (`plugin_scaffold`, `plugin_write`, `plugin_install` ...); the person sees what it asks for
  and allows it or not, and the install is journaled like any change. `examples/plugins/` holds a pomodoro, quick notes,
  a weather page and a hostile plugin that tries 31 ways out.
<!-- @bodyshell:end -->
- **The skill** `skills/bodyshell-customize/` (Agent Skills format) teaches an agent how to work: look first, one small
  change at a time, a summary for the person, English and French together (and, with the AI agents pages, how to write
  a plugin). The server also serves its guides (`ui_guide`), so an agent connected to it needs nothing else.

## Components

The app has the 24 base components every Bodyshell desktop template offers (`docs/gui-components.md` in the Bodyshell
repository), under the same names, and six more: a tree, for rows that hold others, a line of text that may be cut, a
disabled button that says why, a password field, a radio group with a line of explanation for each choice, and a confirm
dialog with a check box. `npx create-bodyshell list --components` lists them, and the manifest declares each one with
its files. Each control is a function that takes the palette and returns an element; the state stays with the caller.
Each component has a file of its own in `src/controls/` (`button.rs`, `dialog.rs`, `select.rs` …), and a few files hold
what several of them share: `common.rs` (the focus ring, the edge of a field, the knob's shadow, the breaks of a long
path), `focus.rs` (what the Tab key reaches, and where the focus goes when its control is gone), `keys.rs` (the keys
that move a cursor among items), `tone.rs`, `popup.rs` (the drop-down list's and menu's popup) and `context_menu.rs`
(the menu a right click opens, whose rows the drop-down menu takes too). `src/controls.rs` declares them, re-exports
what they offer, so a page calls `controls::button` or `controls::dialog`, and keeps the interface state they share
(`Ui`: open popups, open expanders, toasts, focus). The manifest lists, for each component, its file first, then the
shared files it uses and the components it needs.

Every component stands on a small base that works alone, in a project that has none of this template's settings,
pages or user layer: `src/theme.rs` (the palette, the style, the glasses, the fonts' names), `src/accent.rs`,
`src/i18n.rs` with `locales/fr.toml`, `src/controls.rs` with the `Ui` state and none of the components, and the helpers
of `src/controls/` that any component may use (`common.rs`, `focus.rs`, `keys.rs`, `tone.rs`, `heading.rs`, `island.rs`). The
fonts are not part of it: `src/fonts.rs` builds Instrument Sans and JetBrains Mono into the app, and where they are not,
the system's fonts stand in. It needs `gpui_ce_kit`, `serde`, `toml` and `log`. The base reads the appearance chosen through
`theme::set_source`, which `settings::init` calls with the saved settings and the colours of the theme folder and the
user layer; without it, the look takes `theme::Appearance::default()`: the system's light or dark, frosted glass, the
theme's own tint, animations, and a solid window. In the same way `i18n::set_own_words` gives the user layer's words
their place before the catalogue's.
<!-- @bodyshell:if gallery -->
The **Components** page shows each one, with its states.
<!-- @bodyshell:end -->

| Component | Function |
|---|---|
| `button`: main, standard, accent, subtle, danger, disabled, icon and text, icon alone, start then stop | `button`, `button_of` with `ButtonKind`, `run_button`, `disabled_button`, `icon_button`, `bar_button` |
| `explained-button`: disabled, with its reason in a tooltip | `explained_button` |
| `text-field`: label, placeholder, hint or error, disabled | `field` with `Note`, `text_input` (round a GPUI Kit `InputState`), `text_field` |
| `password-field`: hidden, until the button at its end shows it | `password_field` (round an `InputState` made with `masked(true)`), in `field` |
| `textarea`: grows with its text, then scrolls | `textarea` (round a GPUI Kit `TextareaState` made with `auto_grow`), in `field` |
| `checkbox`: on, off, mixed | `checkbox`, `checkbox_of` with `Check` |
| `switch` | `switch`, `switch_labeled` |
| `radio-group` | `radio_group` |
| `radio-details`: each choice with what it does under it | `radio_details` |
| `select` (glass panel) | `dropdown` |
| `slider` | `slider` |
| `tabs` | `tabs`, `tabs_icons` |
| `list`: one or several selected | `list` with `ListRow` and `Selection` |
| `table`: sorted by a column | `table` with `Column` and `Sort` |
| `tree`: rows that hold others, open or closed; files by folder | `tree` with `TreeRow`s, `by_folder` |
| `dialog`, `confirm-dialog` (glass card) | `dialog`, `dialog_with`, `dialog_button`, `confirm_dialog` |
| `confirm-option`: a confirm dialog with a check box, and what it means | `confirm_option` with a `DialogOption` |
| `dropdown-menu` (glass panel) | `dropdown_menu` with `MenuItem`s, `menu_button` with `Choice`s |
| `tooltip` | GPUI Kit's `Tooltip` on every icon button; `tooltip_button` shows it on keyboard focus too, and so does `explained` round a control of your own; `tip` for a long text |
| `clipped-text`: one line, cut with "…" where the room runs out, whole in a tooltip | `clipped`, and `clipped_inside` for the text of a row or of a button |
| `progress-bar`: a value, or unknown | `progress_bar` |
| `spinner` | `spinner`, and `slow_spinner` for a mark that may stay for minutes |
| `toast`: four at once, two lines of each until a click opens it, above the bars at the foot of a page | `toast`, with `toast_layer` once at the window's root and `toasts_above` in such a bar |
| `alert`: info, success, warning, danger | `alert` with `Tone`, and `info_bar`, `banner` |
| `badge`: neutral, accent, success, warning, danger | `badge_of` with `Tone`, `badge`, `chip` |
| `empty-state` | `empty_state` |
| `card`: a title, content, actions; a setting row | `card_with`, `card`, `panel` |
| `separator`: across, down | `separator`, `separator_vertical` |
| `collapsible` | `expander` and its rows `sub` |
| Context menu on a right click or the Menu key (glass panel) | `.context_menu(…)` (trait `ContextMenuExt`) with `MenuItem`s, `context_menu_layer` at the root |
| A text field's edit menu, in the interface's language | `field_menu!(state)` passed to the field's `context_menu`, `edit_menu` |
| Page title, section title, island | `page_header`, `section`, `island` |

Every control has a role and a name for assistive technology (gpui-ce's AccessKit tree: `role`, `aria_label`,
`aria_toggled`, `aria_selected`, `aria_expanded`). The Tab key goes through the controls; a radio group, a row of tabs,
a list, a table's body and a tree are one stop each, moved through with the arrows. In a tree, Right opens a row, then
goes to the first one it holds; Left closes it, then goes to the one it is in; the first letters of a row go to it, and
the Menu key opens its menu. The Tab key passes over a disabled button, but not over one that says why
(`explained_button`), nor over a text that is cut (`clipped`): it stops there for the tooltip to be read. In a dialog
with an option, it goes from the two answers to the check box. A drop-down list or menu that is open, from the keys or
with a click, keeps them: the arrows, Home and End move in it, Enter chooses, Escape closes it, and Tab closes it and
goes on. The control Tab reaches comes into view in whatever scrolls round it. When the control that has the focus
leaves the screen, the keyboard goes on from its place: a row that left its list gives the focus to the row next to it,
a panel that closed to the button that opened it; after anything else the page holds it, so the shortcuts go on
answering, and Tab goes to the control that followed (`focus_lost`, called by `on_focus_lost` in `app.rs`). A page takes
part with `tab_stop` round its own rows and buttons (`ringed` draws the ring of a round one), `row_keys` on a column of
rows for the arrows to go from one to the next, `text_stop` round a text area, `scroll_area` round what scrolls, and
`opened_by` round a panel a button opens in the page. An editor that keeps Tab to indent is left with Escape: `leave`
hands the focus to the page, and Tab goes on from there. The control the keys go to wears a ring, in the accent, or in
the ink of the text where the accent would not show; on what a colour fills, it is drawn apart, inside the edge of a
filled button, in the ink of its words, and round a switch. It stands out 3 to 1 at least from the page and from the
control, in every theme of the library and with every accent offered (a test checks it). The window's root calls
`controls::begin_frame` and `controls::end_frame` around its draw: they read the Animations setting (the spinner and the
progress bar only breathe when the system asks for less motion) and move the focus into a dialog that opens and back out
of it when it closes.

Each component also installs alone into another project of `gpui_ce_kit` 0.3, one this tool did not make. At its
root, `npx create-bodyshell add <component> --stack gpui-ce` brings the base first (the files above, and the crates
`serde`, `toml` and `log`), then the component's files, the components it needs, its lines in `src/controls.rs` and
its French texts in `locales/fr.toml`; installing again changes nothing. The project names the toolkit `gpui_kit`
(`gpui-kit = { package = "gpui_ce_kit", version = "0.3.0" }`), declares `mod controls;` and the base's other modules,
and calls `controls::begin_frame` and `controls::end_frame` around its draw. Each component has a page in the Bodyshell
repository, under `registry/gpui-ce/docs/`, and the registry's README gives the install step by step, from `cargo new`
to the first build: [Installing a gpui-ce
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-gpui-ce-component).

The agent components of `src/ai/` install the same way, one by one: in a project of this template that has no AI
agents pages (`npx create-bodyshell add conversation`), or in another `gpui_ce_kit` 0.3 project. They are
`conversation` (`chat.rs`), `composer`, `markdown`, `usage` and `provider-identity` (`provider.rs` with the marks of
`assets/providers/`); each brings `agent-look` (`look.rs`: the hues and the agents' states they share, and
`src/ai/mod.rs`), the base components it uses, its line in `src/ai/mod.rs` and its French texts. Another project
declares `mod ai;`. They read no setting: the app hands the providers' colours over with `provider::set_colored`, which
`settings::init` calls; without it, the providers wear their colours.

What the tests cover, and what was checked by hand: `cargo test` covers the keys of the list, the table's sort, the
tree's keys, the place of its keyboard row and the files put by folder, the keys shared by the tabs, the radio group and
the menus (arrows, Home, End, Page Up and Page Down, the first letters), the slider's keys, the toasts' clock and the
places they share. On the Components page, in English and in French, these were checked by hand: every control drawn
with its states; Tab from one control to the next; the arrows in the tabs, the list, the table, the tree, the radio
groups, the drop-down list and the menu; a tree's row opened, closed, and its menu opened with the Menu key; the focus
put on a dialog's safe answer, kept among its buttons by Tab, and given back on Escape; a toast, its action, its opening
and the pointer that holds it; the expander; the tooltip on keyboard focus and Escape, that of a disabled button and
that of a cut text; a password hidden, shown and typed on; the option of a dialog, ticked with Space and with a click.
Not checked yet: what a screen reader says, the less-motion look. gpui-ce can drive a window in a test (`TestApp`,
behind its `test-support` feature), which this template does not use yet.

Menus and lists stay inside the window and close on a click beside them or on their button, or with Escape.

A context menu goes on any element: `.context_menu(|window, cx| vec![MenuItem::new(tr("Copy"), …).icon(L::Copy)
.keys("Ctrl+C"), MenuItem::separator(), MenuItem::new(tr("Delete"), …).danger()])`. A right click opens it where the
pointer is; the Menu key or Shift+F10 opens it under the element, while the focus is on it or on a control inside it.
The arrows, Home, End and the first letters move in it, Enter and Space choose; Escape, Tab, a choice or a click beside
it closes it. GPUI Kit's text fields have their own menu (in English, and native under Windows): `field_menu!` replaces
it with the glass menu in the interface's language.

<!-- @bodyshell:if agents -->
## AI agents

In **Conversation**, use the play button or Ctrl+Shift+Y (Cmd+Shift+Y on macOS) to open the
offline recording. Deny the preview edit, open the main branch and allow the edit once.
Resume after the failed tests, then resume after the interrupted retry. The four attempts
stay in order. **Orchestration** shows the calls and their links, and **Comparison** shows
the outcomes and progress. Return to the conversation to answer an outstanding request.
Closing the recording keeps the session and draft. Restart clears only the recorded attempts.

The recording in `src/recording.json` is read by `src/replay.rs`. Its paths, commands and
results are display data. No provider, filesystem operation or actual permission is involved.

Seven pages, in the **AI agents** group of the pane. They take up Zeron's agent components (the composer and its
mentions, the model picker, the activity tree, the state hues) and ideas from Zed's agent panel (the changed files to
accept or reject, feedback under a reply, the tools' permissions), without Zed's code. The sixteen providers, their
marks and the usage counters are those of the Vue and React templates.

Everything they show is **demonstration**: model names, plans, usage, prices, scores, plugins and servers are made up
to show the views. The state is in `src/pages/agents.rs` (`AiDemo`), to be replaced by your application's; a timer
(`AiDemo::start_ticker`) moves the orchestration and the browser on and redraws only the page that moves.

| Page | What it shows | Components |
|---|---|---|
| Conversation | A session: a message with attached files, a foldable thought, an activity tree (reads, searches, commands and their output folded in a fade), a reply in Markdown, delegated sub-agents, changed files by folder to accept or reject, a request for leave to run a command, an artifact card, feedback. Header and composer on glass, over the thread that scrolls under them | `ai/chat.rs`, `ai/markdown.rs`, `pages/chat.rs` |
| Composer (in Conversation) | A glass pill: foldable to-do list, attachments, a field that grows, `@` file or folder, `/` command, `$` skill (↑ ↓, Enter or Tab, Escape), model and effort picker, access mode, folder, branch, context ring (amber at 75 %, red at 90 %). Enter sends, Shift+Enter goes to the next line, ↑ ↓ bring back the messages sent (while the draft is empty or holds one of them), `/clear` empties | `ai/composer.rs`, `ai/usage.rs` |
| Orchestration | An agent that splits the task for four others: a graph of glass nodes on a field of dots, links that move during the work, a timeline with the present moment and a rate limit, messages between agents; pause, resume, restart | `pages/orchestration.rs` |
| Comparison | The same task given to three agents, side by side (time, tokens, cost, tests, lines, the best marked, "Prefer"); solo, multi-agent or both benchmarks, in grouped bars with tooltips; cost against score | `pages/compare.rs` |
| Browser | Tabs, an address bar, a made-up site an agent goes through: its pointer glides and clicks, the page's edge takes its colour, its steps scroll on a glass panel over the site, it stops before paying and asks; pause, next step, take the controls, start again, and "What the agent sees" (its numbered targets) | `pages/browser.rs` |
| Artifacts | A gallery like Claude's: All, Yours, By the agents tabs, search, kind filter, grid or list, six tiles to create (Documents, Slides, Spreadsheets, Design, Data, Whiteboard), each card showing the top of its page. The editor shows the page as it reads (the system's web view), its coloured code, or both side by side; versions (who wrote what), "Edited by you", Save (Ctrl+S) or Revert, attachments, download as a single HTML file, open in the browser, trash, and asking the agent for a change from a glass island. See "HTML artifacts" below | `artifacts/`, `pages/artifacts/` |
| Providers | A quota banner on glass, the sixteen providers' identities (tile, chip, colour), usage windows with their pace, prices for a chosen volume and cache share | `ai/provider.rs`, `ai/usage.rs`, `pages/providers.rs` |
| Plugins | **App plugins**: the plugins installed in Bodyshell (a switch, remove, their permissions, Review and allow) and the drafts an agent is writing, with their preview; **Agent plugins** (a demonstration): plugins and what they may touch, consent before the first start; MCP servers (connected, sign-in needed, stopped), every `/` and `$` command with its origin, search | `pages/plugins.rs`, `plugins/page.rs` |

Good to know:

- **A provider's identity**: `provider::find("codex")` gives its mark, name and colour; `identity(p)` draws from it
  the ink, wash, edge and glow for the current theme; `tile`, `chip`, `mark`, `dot` and `series_color` draw them.
  With the `provider_colors` setting at `false` (handed over by `provider::set_colored`), everything goes to the text's ink and the charts' series take greys
  of different opacities.
- **States**: `look::Status` takes up Zeron's eight states (working, waiting, question, approval, plan, done, failed,
  limited), each with its word, icon and hue; `status_pill`, `status_dot` (which breathes) and `status_icon` (the
  ring turns). `shimmer` sweeps a light over a text that is under way (the agent's working word, the tool that runs),
  and stays still when animations are off.
- **Plugging an agent in**: `AiDemo::send` gets the message sent (and hands it to the live agent, below),
  `ArtifactsState::ask_agent` a request to change an artifact; `BROWSER_STEPS` and `SCHEDULE` (orchestration) are the runs of events to replace with your agent's.
- The marks are one-colour SVGs, tinted by `text_color` (`svg().data(..)`): adding one is putting its file in
  `assets/providers/` and a line in `PROVIDERS`.
- The Markdown (`ai/markdown.rs`) covers what an agent's reply uses: headings, paragraphs, lists and check boxes,
  quotes, code blocks, rules, **bold** and inline `code`. No italics or tables.
- The window opens at 1240 × 800 to give these pages their room.

<!-- @bodyshell:if live-agent -->
### The live agent

This part is the `live-agent` module, in no profile: a project has it only when created with
`--with live-agent` (or given it later with `npx create-bodyshell add live-agent`). What you send in **Conversation**
goes to **Claude Code** when it is installed and a Claude model (Opus, Sonnet or
Haiku) is chosen in the composer; otherwise the demonstration reply follows. Its thinking, the tools it uses (in the
activity tree, each with its state and the first line of its answer) and its reply come in as it writes them. The
send button becomes a stop button while it works; Escape stops it too. The next message carries on the same session,
so it remembers the conversation; `/clear` starts a new one.

- **Where it works**: the folder the app was started from (the composer's folder chip shows it).
- **What it may do**: the composer's access chip. **Ask** runs Claude Code in its `default` mode: a tool that needs
  leave is refused (the requests do not reach the page yet), **Plan** in `plan` mode (it changes nothing), **Act
  alone** in `acceptEdits` mode (it edits files in its folder without asking). Your own Claude Code settings and
  permission rules apply.
- **Model and effort**: the composer's picker, handed over as `--model` (`opus`, `sonnet`, `haiku`) and `--effort`.
- **Finding it**: `CLAUDE_CODE_EXECUTABLE`, else `claude` on the PATH, else `~/.local/bin`. It uses your Claude Code
  sign-in.

`src/live/mod.rs` holds what every agent shares: the `Agent` trait, its `RunRequest`, the `AgentEvent`s every adapter
speaks, and `Turn`, which folds them into what the page shows. `src/live/claude.rs` is Claude Code's adapter: it starts
`claude --print` with JSON lines both ways for each turn and `--resume`s the session for the next. Another agent is
another adapter that turns its messages into `AgentEvent`s. `cargo test -- --ignored claude_code_for_real` drives the
Claude Code installed on the machine for three short turns (it costs a few cents).
<!-- @bodyshell:end -->

## HTML artifacts

Each artifact is a folder on the disk, in the application's local data (`%LOCALAPPDATA%\bodyshell-gpui-ce\artifacts`
under Windows, `~/.local/share/bodyshell-gpui-ce/artifacts` under Linux; the `BODYSHELL_ARTIFACTS_DIR` variable puts it
elsewhere):

```text
artifacts/
  launch-plan-7f3a/
    artifact.toml   title, kind, language, author, versions (author, date, file)
    v001.html       one version per file
    v002.html
    thumb.png       the gallery's tile (the top of the page, taken by the preview)
    assets/         the attachments, shared by all versions
      logo.svg
  .corbeille/       what was deleted in the application, to take back by hand
```

- **Preview**: under Windows (WebView2) and macOS (WKWebView), the page shows in the system's web view, set in the
  window (`gpui_ce_components_webview`). It gets the text being typed and reloads 300 ms after the last keystroke,
  keeping its place. It goes through a private protocol (`http://bodyshell.localhost/` under Windows) that serves only
  the page, its attachments (`assets/…`) and the application's scripts (`runtime/…`), under a security policy (CSP).
  Under Linux the library has no web view: a plain preview (text, headings, lists, without styles or scripts) stands
  in, and "Open in the browser" shows the real page.
- **Nothing goes over the web view**: it is native and draws over the window. Its island sits in a band under the
  preview, and the view hides while a menu, a dialog or the splitter's drag is on. Under Windows,
  `vendor/gpui_ce_windows` (see `THIRD_PARTY_NOTICES.md`) puts the GPUI scene under the web view,
  without which it darkens it.
- **Frozen picture and tiles** (Windows): the view takes a picture of the page (WebView2's `CapturePreview`) 1.2 s
  after each load, 250 ms after a scroll, a click or a key, and every 5 s. When the view hides, GPUI draws that
  picture in its place: the glass of the menu or the dialog blurs the real page. The first picture after an artifact
  opens, and the one after a Save, become its tile (`thumb.png`, the top of the page, 560 × 280). Under macOS and
  Linux, a plain background stands for the frozen picture, and the tiles stay those already taken (the examples come
  with theirs).
- **Changes from the page**: a sheet, a whiteboard or a document changed in the preview sends its change to the
  application (`window.ipc.postMessage`): `data:<id>` followed by the rewritten JSON block, or `edit:<n>` followed by
  the HTML of the n-th `data-edit` block. The editor's code follows by the smallest change (the scroll and Ctrl+Z
  stay), the page is not reloaded, the artifact becomes "Edited by you", and Ctrl+S (in the page too) makes a version
  of it. `src/artifacts/source.rs` makes these replacements, without dependencies.
- **Type in the preview**: for a page whose blocks carry the `data-edit` attribute (the Document starter has six:
  header, sections, quote, tip), the header's button reloads the page in typing mode (`?edition`): those blocks are
  typed in directly, outlined with dashes. The rest of the page (pictures, scripts) does not move.
- **With the keyboard**: Tab reaches the gallery's tiles and its cards; in the list, the arrows go from one row to the
  next. Enter opens an artifact, the Menu key its menu. In the editor, the artifacts beside the page are one stop, the
  arrows go through the versions, and Tab indents the code: Escape leaves the code, and Tab goes on to what follows.
- **Attachments**: the editor's paper clip, "Attach files…", or drop files on the editor or the page, or paste a
  picture (a screenshot) in the code, where it goes in at the caret. A page names them by a relative path
  (`<img src="assets/photo.png">`). 25 MB at most per file. Renaming an attachment updates the code being edited.
- **Public libraries**: by default, a page may load scripts, styles and fonts from cdnjs, jsDelivr and unpkg, and
  pictures from the web, like Claude's artifacts. The gallery's setting (the cog) turns it off: the page then reaches
  only itself and its attachments.
- **Kinds**: each kind starts from a page (`src/artifacts/starters/`, in English, and `starters/fr/` in French, chosen
  by the interface's language when the artifact is made) that may load a small script of the application:
  `runtime/slides.js` (16:9 slides, arrows, overview G, full screen F), `runtime/design.js` (a mock-up on a canvas,
  zoom, computer or phone size), `runtime/charts.js` (indicator tiles and SVG charts drawn from a JSON block of the
  page), `runtime/sheet.js` and `runtime/board.js` (see below). The scripts speak the page's language (`<html
  lang>`): English, or French for `fr`. Adding a kind: a variant of `Kind` (`src/artifacts/kinds.rs`), its page in
  `starters/` and `starters/fr/`, and its script in `runtime/` if it needs one.
- **Sheets** (`runtime/sheet.js`): `<div data-sheet="budget">` and its block
  `<script type="application/json" id="budget">` (`cells`, one line per row of the table, `widths` of the columns).
  A cell holds a number, a text or a formula: references (`B3`, `$B$3`, `A1:C4`), `+ - * / ^ %`, `&`, comparisons,
  and SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, PRODUCT, ROUND, IF, ABS, AND, OR (their French names too: SOMME,
  MOYENNE, NB, NBVAL, PRODUIT, ARRONDI, SI, ET, OU). In a formula the point marks decimals and `,` or `;` separates
  the arguments; a typed number reads `1,234.5` and `12%` on an English page, `1 234,5` and `12 %` on a French one.
  Formula bar, a click on a cell while typing a formula to put its reference, arrows, Enter, Tab, Delete, Ctrl+Z and
  Ctrl+Y, copy and paste as tab-separated text (with a spreadsheet or between cells, the references following),
  insert or delete rows and columns (the formulas follow, `#REF!` for what goes), column widths with the mouse, the
  selection's sum and average. Errors: `#DIV/0!`, `#NAME?`, `#VALUE!`, `#CYCLE!`, `#ERROR!` (a badly written
  formula), in French `#NOM?`, `#VALEUR!`, `#ERREUR!`. The first row is the header, a row starting with "Total" is
  bold.
- **Whiteboard** (`runtime/board.js`): `<div data-board="board">` and its JSON block (`elements`: notes, boxes,
  texts, arrows that join two elements by their `id`; keys `type`, `x`, `y`, `w`, `h`, `text`, `color`, `size`,
  `from`, `to`). Tools Select (V), Note (N), Box (B), Text (T), Arrow (A, F in French; drawn from one element to
  another), six note colours; double click to write (or to put a note on the background), drag to move, the corner
  to resize, drag the background to move around, Shift + drag to select, the wheel to scroll, Ctrl + wheel to zoom,
  Delete, Ctrl+Z, Ctrl+D (duplicate), Fit.
- **The first pages' French keys**: sheets, whiteboards and dashboards made before the English starters wrote their
  JSON in French (`cellules`, `largeurs`, `texte`, `couleur`: `jaune`, `fleche`, `nom`, `valeur`…). The scripts still
  read them, and write a block back in the words it came in.
- **Download** and **Open in the browser** write the page as a single file: attachments as `data:` addresses, the
  application's scripts built in.
- **Plugging an agent in**: `ArtifactsState::ask_agent` (`src/artifacts/state.rs`) gets the request and adds the
  answer as a new version; `Store::add_version` keeps a version from any author.
- **Examples**: on the first launch, the gallery gets ten example artifacts (`src/artifacts/demo.rs`), in the
  interface's language, the pages with their tile (`src/artifacts/thumbs/` and `thumbs/fr/`, taken in Chromium).
  "Reset" in the gallery's settings writes them again without touching yours.
- The code is coloured for HTML (with its CSS and JavaScript), CSS, JavaScript, Markdown and Rust: these are
  gpui_ce_kit features (`tree-sitter-*` in `Cargo.toml`), which make the first build longer.
<!-- @bodyshell:end -->

## Adding a page

1. In `src/app.rs`, add a variant to `Page`, its title and icon (`title`, `icon`), and put it in `Page::GROUPS` (the
   top of the pane, under a heading) or `Page::FOOTER` (the bottom of the pane).
2. Create `src/pages/my_page.rs` with a function `render(shell, p, cx) -> Vec<AnyElement>` that returns the page's
   cards, and declare the module in `src/pages/mod.rs`.
3. Add the matching line in `Shell::page_body` (`src/app.rs`), and other words for the page in `words_of`
   (`src/command_palette.rs`): the command palette finds it by its title and by them.
4. Write its texts in English through `tr(…)`, and their French in `locales/fr.toml` (`cargo test` lists what is
   missing).

For a control to change the window's state, pass it `act(cx, |shell, cx| …)`; for a saved setting, add a field to
`Settings` (`src/settings.rs`) and change it with `settings::update(cx, |s| …)`.

## Renaming the application

`create-bodyshell` already gave the app its name. To change it later:

| What | Where |
|---|---|
| Package and executable name | `Cargo.toml`: `name`, `[[bin]] name`, `description`; `installer/build.ps1`: `$name` |
| Displayed name and desktop id | `src/main.rs`: `APP_NAME`, `APP_ID` |
| Settings folder | `src/settings.rs`: `APP_DIR`, and the `BODYSHELL_CONFIG_DIR` variable |
| Materials test variable | `src/platform.rs`: `BODYSHELL_NO_BACKDROP` |
| Name shown by Windows (Task Manager, Open with) | `bodyshell.rc`: `FileDescription`, `ProductName`, `OriginalFilename`, `InternalName` |
| Publisher shown by Windows | `Cargo.toml`: the first of `authors` |
| Resource file | rename `bodyshell.rc` and update its name in `build.rs` |
| Icon | replace `assets/bodyshell.ico` (and its path in the `.rc` file, `build.rs` and `installer/build.ps1` if you rename it) |
| The About page's emblem | `L::Shapes` in `src/pages/about.rs` |
| Version | `Cargo.toml`: `version` (shown on the About page and in the `.exe`) |
| Copyright holder | `LICENSE`: add your copyright line, keeping rustyfiles' and Zeron's |

A search for the app's name (ignoring case) in the project finds all these places.

## Windows installer

```powershell
powershell -ExecutionPolicy Bypass -File installer\build.ps1
```

This builds the app, then its installer, `target\installer\<app>-<version>-setup.exe`. It needs two things, and says
which one is missing:

- **NSIS 3**, the free tool that makes the installer: `winget install NSIS.NSIS`. The script looks for it on the `PATH`,
  in its usual folder and in the one where Tauri keeps its own; `-MakeNsis <path>` gives it another `makensis.exe`.
- **A publisher**: `authors = ["Your name"]` in `Cargo.toml`. Windows shows the first one, without its e-mail address, in
  the properties of the app and in the list of installed apps.

The installer has the name, the icon and the version of the app, and speaks French on a French Windows, English
elsewhere. It installs for the current user, without administrator rights, in `%LOCALAPPDATA%\Programs`, and puts the app
in the Start menu; the desktop shortcut is a box of its last page, not ticked. It never stops an app that is open: it
asks to close it. `/S` installs without a window, and `/D=<folder>`, last, chooses the folder. Uninstalling removes what
was installed and leaves what the person made: the settings in `%APPDATA%\bodyshell-gpui-ce`, and all that is in
`%LOCALAPPDATA%\bodyshell-gpui-ce`.

Good to know:

- The app starts on a PC that lacks Visual C++'s library, because `.cargo/config.toml` links it into the app. A
  `RUSTFLAGS` variable takes the place of that file's flags: the script then refuses to make the installer.
- `LICENSE`, `THIRD_PARTY_NOTICES.md` and the licences of the fonts and of gpui-ce are installed beside the app. Whatever
  else your app needs there goes in the two sections of `installer/setup.nsi`, `App` and `Uninstall`.
- Nothing is signed: on another PC, Windows says that it does not know the publisher, and Smart App Control can refuse
  the installer. Signing asks for a certificate of your own.

## Third-party licences

The app is under the MIT licence (`LICENSE`), with the copyright notices of rustyfiles and Zeron, whose code and values
it takes up. The components used keep their licence: gpui-ce and gpui_ce_kit (Apache-2.0), Instrument Sans, JetBrains
Mono, Geist, Barlow and Barlow Condensed (SIL OFL 1.1, `assets/fonts/*-OFL.txt`), Lucide (ISC), windows-rs (MIT or Apache-2.0), the Nord palette
of the theme example (MIT).
<!-- @bodyshell:if agents -->
The AI agents pages show providers' marks from Lobe Icons (MIT; the marks stay their owners') and draw on Zed's agent
panel without taking its code (Zed is under GPL-3.0).
<!-- @bodyshell:end -->
The details are in `THIRD_PARTY_NOTICES.md`, to ship with your distributions.
