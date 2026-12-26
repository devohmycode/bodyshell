# Changelog

What changes in the gpui-ce template. A release is tagged `gpui-ce-v<version>`; until the first one, projects are made
from the default branch.

## 0.10.0 — 2026-12-26

### Added

- **Five controls**, each shown on the Components page and each installed alone if you wish:
  - `controls::clipped`, a line of text that ends with "…" where the room runs out: hover, or the Tab key, shows it
    whole. `controls::clipped_inside` is for the text of a row or of a button.
  - `controls::explained_button`, a disabled button that says why, on hover and on the Tab key.
  - `controls::password_field`, a text field that hides what is typed, with a button that shows it.
  - `controls::radio_details`, a radio group with a line of explanation under each choice.
  - `controls::confirm_option`, a confirm dialog with a check box for what goes with the action.
- **A tooltip for a control of your own**: `controls::explained` makes it a stop of the Tab key, with a text that hover
  and the keyboard both show, and `controls::tip` puts a long text on several lines.
- **A Windows installer**: `installer/build.ps1` builds the app, then a setup with its name, its icon, its version and
  its publisher, in English and in French, for the current user. It needs NSIS; the README says how.
- **The app's publisher**, the first of the `authors` of `Cargo.toml`, is in the properties of the executable.

### Fixed

- **The page of a plugin or of an artifact opens in a minimized window too**, under Windows. It stayed empty when the app
  started minimized, and an agent that called a plugin's tool then got no answer. With two screens of different scales,
  it no longer comes back too large either.
- **An accent is right in Windows**: a project in a folder such as `C:\Users\Zoé` did not build, and an app named "Idées"
  was "IdÃ©es" in the properties of its executable.
- **A page that opens no longer takes the keyboard from another window**, under Windows: it waits until you come back to
  the app. A plugin's tool that an agent calls leaves the keyboard where you type.

## 0.9.1 — 2026-12-26

### Changed

- **"Restore the default appearance" asks first**: one click no longer loses the theme, the colours, the shapes, the
  fonts and the text size that were chosen.

### Fixed

- **A notification no longer covers the button that sends a message**: it stands above the bar at the foot of the page,
  in Conversation, Artifacts, Browser and Frosted glass. In a bar of your own, `controls::toasts_above` says where it
  is.
- **A key pressed while an artifact or a plugin opens is no longer lost**, under Windows: while a web view was made, no
  key reached the app.
- **The shortcuts work in the page of an artifact or a plugin too**, under Windows. Such a page takes the keyboard as
  soon as it opens, and Ctrl+K did nothing there. Ctrl+B, Ctrl+I and Ctrl+U stay the page's
  (`src/artifacts/web_keys.rs`).

## 0.9.0 — 2026-12-25

### Added

- **A command palette**, with Ctrl+K or the magnifier of the title bar: it finds a page, a tab of Appearance or an action
  by its name, in English and in French, by a word that means the same, without accents, and forgives one wrong letter
  (`src/command_palette.rs`). `controls::dialog_field` is its frame: a field over what it finds.
- **The keyboard shortcuts can be changed**, in Appearance › Shortcuts, by pressing the new keys. A key that already does
  something is said before it is taken, a key that types a sign (AltGr) or that a text field takes is refused, and each
  action goes back to its first key. The changes are in the history of the customizations.
- **A tree**: `controls::tree` draws rows that hold others (`TreeRow`), as one stop of the Tab key. The arrows, Home,
  End and the first letters move in it, Right and Left open and close a row, Enter chooses it, the Menu key opens its
  menu. `controls::by_folder` makes the rows of a list of files. The Components page shows one, and it installs alone.
- **The keyboard opens the context menus**, with the Menu key or Shift+F10, under what has the focus. The arrows, Home,
  End and the first letters move in a context menu, opened with the mouse too; Enter and Space choose, Escape and Tab
  close it. `context_menu` now asks for an element that takes children.
- **For the pages of an app**: `controls::opened_by` gives the keyboard to a panel that a button opens, and back to the
  button when it closes; `controls::row_keys` takes the arrows through a column of rows; `controls::leave` takes the
  focus out of an editor that keeps the Tab key; `controls::ringed` draws the keyboard's ring on a face of your own.

### Changed

- **The shortcuts stay behind what is open**: none runs over a dialog, a list or a menu, again while the key is held, nor
  for a sign typed with AltGr. In `keybindings.json`, the action `none` frees a key of the app, `pane.entry-<n>` shows an
  entry of the pane, and F11, which nothing used, is no longer reserved.
- **The app starts in the system's language**, English or French, until the person chooses one: `platform::language`.
  Settings already saved keep the language they hold.
- **The files an agent changed are put by folder**, in a tree, in Conversation. `chat::changes` takes two more values:
  what the person closed and chose (`chat::Changed`), and what choosing a row does.
- **The Tab key reaches the whole Artifacts page**: the tiles, cards and rows of the gallery, the header of the editor,
  its versions and its Send button. The artifacts beside the editor are a tree. Tab indents the code: Escape leaves it,
  and Tab goes on. A question of this page puts the focus on its safe answer, and Escape closes the question alone.

### Fixed

- **An app whose graphics card refuses to draw opens all the same**, under Windows. A card may give a device, then refuse
  what the window draws with, as in a virtual machine: the app closed at once and said nothing. The processor now draws
  (Windows' own software adapter), as `GPUI_SOFTWARE_RENDERER=1` asks for from the start. A start that fails all the same
  says why in a message of the system's. And a card lost while the window is open, when its driver is updated or stops,
  no longer closes the app: the window is drawn again with it, or with the processor.
- **Two texts had no French in a project with the gallery and without the AI agents pages** (`--profile minimal --with
  gallery`): its tests failed.

## 0.8.0 — 2026-12-25

### Added

- **A long notification opens whole.** A toast shows two lines of its title and two of its text; a click opens the one
  they do not hold, with every line of it and a button that copies it. One is open at a time, and a very long text
  scrolls inside its card.
- **How long notifications stay is a setting**: 1 to 30 seconds (`toast_seconds`, 5 by default), or until they are
  closed (`toasts_stay`), in Appearance > General. One with a button stays 10 seconds at least.
- **A button that starts something, then stops it**: `controls::run_button` is one button at one place, as wide in both
  states. The second press of a double click does not stop what the first one started; the Stop button of the `live-agent`
  module's composer leaves it aside too.

### Changed

- **An error stays until it is closed**, and so does a toast that two lines do not hold. Four toasts show at once:
  beyond, the oldest that goes by itself leaves, and one that stays waits for a place and comes back. The same error
  twice is one toast.
- **The blur of a glass is worked out only where it shows**, under Windows. gpui-ce blurs the whole window once for each
  menu, island or card of glass. The changed copy of its Windows platform (`vendor/gpui_ce_windows`), so far in the
  projects with the `agents` module, is now in every project.
- **What moves while a task lasts draws less**: the spinner, the progress bar without a total, and the dots, the sweep of
  light and the pulses of the AI agents pages draw the window at most 30 times a second. `controls::slow_spinner` turns
  in steps, ten a second, for a mark that may stay for minutes.
- **The files of the user layer are followed off the interface's thread**, and every three seconds instead of twice a
  second while the window is minimized.
- **The libraries come from Windows' own folder**: one left beside the app, in Downloads for instance, is never loaded in
  the place of the system's.
- **The keyboard's ring shows on what the accent fills.** It was the accent on the accent: 1.0:1 on the main button,
  1.2:1 on a switch that is on. It is now inside the edge of a filled button, in the ink of its words, and round a
  switch, 2 px away from its track: 3:1 at least in every theme of the library, which a test measures. On an accent the
  person chooses, the words of a filled button are held to 3:1 too: white on Lavender (2.7:1) gives way to the dark ink.
- **It shows on the page and on a quiet control too.** It was a thinned accent, 1.9:1 round a grey button in the light. It
  is now the accent itself, or the ink of the text in the themes whose accent is too close to the page: 3:1 at least on
  the page, a card, a grey button, a chosen row and an alert, in every theme of the library and with every accent offered.
- **Red is kept for what cannot be undone.** Moving an artifact to the trash, from where the person can take it back, wears
  the accent; resetting the examples, which loses the versions added to them, wears red. `controls::confirm_dialog` takes
  the `ButtonKind` of its answer after its label: `ButtonKind::Danger` for one that cannot be undone.
- **The settings are saved four times a second at most**, with the newest values. Pulling a slider or the edge of the window
  wrote `settings.toml` at nearly every step. What still waits is saved when the app closes.
- `controls::toast_layer` takes the window: `controls::toast_layer(&p, window, cx)`. The look has one more field,
  `theme::Appearance::toast_life`, in place of the constant of `toast.rs`: an app with settings of its own fills it.
- A toast's text is named for assistive technology, all of it, even when it is cut on screen.

### Fixed

- **A shortcut with a digit answers on every keyboard.** The row of digits of a French keyboard types signs, and GPUI
  names its keys by them: neither Ctrl+1 to Ctrl+9, for the pages, nor a digit in `keybindings.json` did anything.
- **The Tab key stops on the drop-down lists, the menus, the sliders, the lists and the tables.** It passed over them:
  the `tab_index` of an element does not reach a focus handle it is given.
- **A drop-down list or a menu opened with a click takes the keys**: the arrows, Home, End, Enter and Escape. Tab closes
  it, choosing nothing, and goes on. A list longer than its panel follows the row the keys are on.
- **The keyboard goes on from its place when the control that has the focus leaves the screen.** A row removed from its
  list gives the focus to the row next to it. After anything else, a change of page for instance, the page holds it: the
  shortcuts go on answering, and Tab goes to the control that followed.
- **The control the Tab key reaches comes into view**, in whatever scrolls round it; in the conversation, between the header
  and the composer, which float over it.
- The tiles of the Home page wear the keyboard's ring.

## 0.7.0 — 2026-12-24

### Added

- **A theme's faint colours are raised** when it is worn (`src/legible.rs`): the texts to 4.5:1 on the window and on the
  cards, the edges of the fields and the track of a switch that is off to 3:1, the tones to 4.5:1 as the ink of a badge.
  The colours that already have their contrast stay as they are written. A test measures every theme of the library in
  the light, the dark and the black.

### Changed

- **The Appearance page has four tabs**: Theme, Window, Text and General, instead of nine sections one under the other.
  The shapes and details, the layout and the palette's colours wait under **Fine settings**, folded, in Theme. The tab
  open stays when the person comes back to the page. No setting is added, removed or renamed.
- **Graphite's quiet colours are stronger**: secondary and tertiary texts, the four tones in the light, the edges of the
  fields and the track of a switch that is off, which was hard to see (1.2 to 1.5:1). A check box and a round option take
  the edge of the fields; the groove of a slider, a progress bar and a gauge takes the edges' colour.
- **The window's tint is 60 % at least**, so that a bright or a dark desktop does not drown the text. A lower
  `window_tint` in a theme, a token or `settings.toml` counts as 60; `settings_set` refuses it.
- `tokens.json` and `docs/tokens.md` also hold the edges of the controls and the badges. `verify` checks them with a
  create-bodyshell later than 0.6.0, which checks the texts alone.

### Fixed

- **A plugin's page starts.** The app kept its answers until the page said it was ready, which the page says after the
  first answer: every plugin stayed at its start, with no storage, no command and no tool, and `plugin_preview` found
  that its bridge never started.
- A plugin is no longer stopped because the person comes back to its page after eight seconds: only a ping the page
  leaves unanswered counts.
- A tool's call, a command and a change of theme wait until the page has read what it keeps as it starts. A note added
  before was lost, and could be written over the ones kept.

## 0.6.1 — 2026-12-24

### Fixed

- A second press on the button of an open drop-down list or menu closes it. The press outside its panel closed it, and
  the click opened it again.
- A window closed within two seconds of its opening no longer passes for a failed start, which turned the
  customizations off at the next one.
- A text field, a text area and the artifacts' fields show the accent on their edge while they have the focus, by a
  click as by Tab (`controls::with_field_edge`).
- **Restore the default appearance** leaves the artifacts' access to public libraries as it is, instead of turning it
  back on.

## 0.6.0 — 2026-12-21

### Added

- **A theme sets the window's look too**: the `[style]` table of a `theme.toml` (and the `style.*` tokens of the user
  layer) now also takes `theme`, `backdrop`, `window_tint`, `glass`, `card_glass`, `animations`, `font_scale`,
  `provider_colors` and `prompt_frost`. In `settings.toml`, these settings are now optional: left out, they follow the
  theme; set in **Appearance**, they win over it, and ↺ brings back the theme's value. An agent changing one of these
  tokens through the MCP server clears the person's override, as for the fonts and the accent.
- **The built-in themes use it**: every theme of the library sets its window material, tint, frosted glass and glass
  cards (Acrylic and glass cards for the tinted-glass themes, Mica with solid cards for Nord, Solarized, GitHub,
  Gruvbox and Oxocarbon).
## 0.5.0 — 2026-12-21

### Added

- **Window state persistence and maximized first launch**: `[window]` in `settings.toml` saves whether the window is
  maximized together with its restored normal rectangle (`x`, `y`, `width`, `height`), flushing synchronously on clean
  close (`on_window_should_close`). First launch starts maximized with a centered `1240 × 800` restore size.
- **Pixel-based text size slider (`11 px` to `22 px`)**: replaces the 4-preset text size dropdown in **Appearance › Text**
  with a continuous pixel slider (default `13 px`, `font_scale` `75..=175 %`) and reset button. Navigation and menu
  `row_h()` automatically expand at larger text sizes so labels never clip.

## 0.4.0 — 2026-12-21

### Added

- **GPU window background gradients (`[gradient]`)**: themes may now declare a 2- or 3-stop diagonal linear gradient
  (`angle`, `dark`, `light`) rendered on the GPU in Oklab space (disabled in pure black OLED mode).
- **Dedicated page title font (`title_font` / `title.font`)**: themes and the user layer may specify a separate
  display font family for page headers, with **Barlow** and **Barlow Condensed** (SIL OFL 1.1) bundled in `assets/fonts/`.
- **Vice City theme** (`assets/themes/vice-city.toml`): sunset 3-stop GPU gradient, translucent plum glass surfaces,
  neon pink accent, Barlow body and Barlow Condensed page titles.

### Fixed

- **Mica and Mica Alt on Windows 11**: replaced the non-rendering `DWMWA_SYSTEMBACKDROP_TYPE` path (blocked by
  `gpui_ce_windows`'s `WS_EX_NOREDIRECTIONBITMAP`) with a cached, desktop-anchored blurred wallpaper surface rendered
  inside an opaque window (`src/mica.rs`), tracking monitor bounds as the window moves or resizes.

### Removed

- Removed the third-party **Zeron** theme (`assets/themes/zeron.toml`) from the built-in theme library.

## 0.3.0 — 2026-12-21

### Added

- Twelve more themes in the library, to choose in **Appearance › Look**: **Dracula** (and Alucard), **Gruvbox**,
  **Solarized**, **Tokyo Night** (Night and Day), **Everforest**, **Kanagawa** (Wave and Lotus), **One** (One Dark and
  One Light), **Ayu**, **GitHub**, **Night Owl** (and Light Owl), **Nightfox** (and Dayfox) and **Oxocarbon**, each
  with a dark and a light side. A colour whose contrast fell short of 4.5:1 for text, or 3:1 for the accent, is moved in
  lightness until it reaches it.

## 0.2.0 — 2026-12-19

Needs create-bodyshell 0.6.0 or later: an older one puts the `live-agent` module in the `full` profile.

### Added

- **A live agent in Conversation**, the `live-agent` module, in no profile: only a project created with
  `--with live-agent` has it. What is sent goes to Claude Code when it is installed and a Claude model is chosen
  (`src/live/`): its thinking, its tools and its reply stream in, the session carries on from message to message, and
  Escape or the stop button ends the turn. The access chip sets its permission mode, the picker its model and effort.
  Without the module, or without Claude Code, the demonstration reply follows as before.
- **A shimmer on what is under way**: a light sweeps over the agent's working word and over the tool that runs, as
  `look::shimmer` draws it. It stays still when animations are off (the setting, or the system's preference), which
  `Palette::animations` now carries.

### Fixed

- In Conversation, Enter sends the draft again (the draft's own binding took it and went to the next line), and the
  mention list's keys reach it: the composer takes its keys with a keystroke interceptor (`AiDemo::key`).

### Changed

- ↑ and ↓ in an empty draft bring back the messages sent, and the conversation follows what comes in while it is
  scrolled to its bottom.
- `ai::chat::ToolRow` holds its verb, target and note as `SharedString`, so that rows can be built from what an agent
  does: a `&'static str` becomes one with `.into()`.

## 0.1.0 — 2026-12-18

### Changed

- The built-in look is now **Graphite**: a glass of neutral greys, near black in the dark and pale grey in the light,
  with a blue accent; the blur, the sheen and the squircles stay. The petrol and amber glass the template wore by
  default is now the **Verre teinté** theme of the library. Appearance › Theme folder becomes **Appearance › Look**.
- A theme no longer lays its accent over the accent the user chose in Appearance.

### Added

- **Appearance › Glass cards** (`card_glass`, off by default): the cards on the page blur what is under them, with
  the islands' blur. The **Frosted glass** page shows it over a scene of colours. An agent may change it with
  `settings_set`.
- A library of themes built into the app (`assets/themes/`, `themes::BUILT_IN`): Verre teinté, Zeron, Nord,
  Catppuccin and Rosé Pine, to choose in **Appearance › Look** with no file to copy. A theme folder named as one of
  them takes its place. Zeron and Nord move there from `docs/themes/`.

- Each base component installs alone into another `gpui_ce_kit` 0.3 project:
  `npx create-bodyshell add <component> --stack gpui-ce` brings the base item first, then the component's files, the
  components it needs, its lines in `src/controls.rs` and its French texts. `registry/gpui-ce/` in the Bodyshell
  repository holds an item and a page per component, and the base item.
- The agent components install one by one too, into a project of the template without the AI agents pages or into
  another `gpui_ce_kit` 0.3 project: `conversation`, `composer`, `markdown`, `usage` and `provider-identity`, each with
  `agent-look` (`src/ai/look.rs` and `src/ai/mod.rs`) and the base components it uses.

### Changed

- `src/ai/provider.rs` no longer reads the settings: `provider::set_colored` hands it the **Provider colours** setting,
  and `settings::init` calls it; without it, the providers wear their colours.
- In `src/ai/mod.rs`, each agent component's `pub mod` line sits in a block of its own, and its French texts are
  grouped the same way in `locales/fr.toml`. Without the AI agents pages, `src/ai/mod.rs` (no longer `look.rs` alone)
  keeps the components it holds from warnings while the app does not use them.
- Each of the 24 base components has a file of its own in `src/controls/` (`button.rs`, `dialog.rs`, `select.rs` …).
  `src/controls.rs` declares them, re-exports what they offer, so `controls::button` and the other calls do not
  change, and keeps the interface state they share (`Ui`).
- What several components share has a file of its own: `common.rs` (the focus ring, the knob's shadow, `MenuRun`),
  `keys.rs` (the keys that move a cursor among items), `tone.rs`, `popup.rs` (the drop-down list's and menu's popup)
  and `context_menu.rs` (the menu a right click opens, and a text field's edit menu).
- The manifest lists, for each component, its own file first, then the shared files it uses, and the components it
  needs (`requires`: the dialog needs the button, the collapsible the card, the text area the text field …). What the
  base holds (`src/controls.rs`, `common.rs`, `keys.rs`, `tone.rs`) is listed once, in the base item.
- The base the components stand on works alone: `src/theme.rs`, `src/accent.rs`, `src/i18n.rs` (with
  `locales/fr.toml`), the shared `Ui` state of `src/controls.rs` and the helpers `common.rs`, `keys.rs`, `tone.rs`,
  `heading.rs` and `island.rs` no longer read the settings, the theme folders or the user layer.
  - The fonts' names (`SANS`, `MONO`, `SYSTEM_MONO`) moved from `fonts.rs` to `theme.rs`: the base needs neither
    `fonts.rs` nor `assets/fonts/`, which build the fonts into the app.
  - The look reads the appearance through `theme::set_source`, which `settings::init` calls; without it,
    `theme::Appearance::default()`: the system's light or dark, frosted glass, the theme's tint, animations, a solid
    window. `ThemePref` and `BackdropPref` moved to `theme.rs` (`settings` re-exports them).
  - `theme::window_material` takes the app (`cx`), and `theme::window_shows_through` an `Appearance`
    (`Settings::appearance()` gives one).
  - The user layer's words reach `i18n::tr` through `i18n::set_own_words`.
  - The toasts and the open context menu keep their state in a global of their own, beside `Ui`; `Ui::context` is
    now a `bool`.
- In `src/controls.rs`, each component's `mod` and `pub use` lines sit in a block of their own, which a project keeps
  with the component; `popup.rs` and `context_menu.rs` come with the components that use them. The components' French
  texts are grouped the same way in `locales/fr.toml`: the toast's, and the edit menu's for the text field, the text
  area and the drop-down menu.
