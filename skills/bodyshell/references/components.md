# Components

```bash
npx create-bodyshell list --stack react --components --json   # the components that come one by one
npx create-bodyshell show code-block --json                   # in a project: its API, examples, texts
npx create-bodyshell add code-block prompt-input --json       # in a project, its work committed
```

- `show` gives what a component is, the modules that bring it, the components and npm packages it needs, and for
  React and Vue its `api` (props with their types and defaults, events, slots, exported types, texts) and
  `examples` taken from the gallery, which the template's build checks. Use an example as the starting point.
- `add` takes components by name (or by file name, such as `CodeBlock`) and modules alike. A component brings its
  files, the components and shared files it imports, its npm packages, and its texts in English and in French. The
  answer lists what was `added`, what came with it (`brought`), what was already `present`, and the `files` changed;
  when `reinstall` is true, run the install command again. Then run `verify`. A component the project already has
  (one of a kept module, such as `code-block` in the `agent` profile) comes back in `present`, with nothing added:
  the table below gives each component's module, and the project's `bodyshell.json` its modules.
- A component never holds a text of its own: React components take theirs in a `labels` property, from the
  messages of the language in use (`t.ui.<component>`); Vue components read them with `t()`.
- In a React, Vue or Svelte project made otherwise, the same components install with shadcn, shadcn-vue or
  shadcn-svelte from the repository's `registry/` folder (see its README).
- In a Rust project made otherwise, gpui-ce's components install with create-bodyshell itself. The project depends on
  `gpui_ce_kit` 0.3 under the name the code uses (`cargo add gpui_ce_kit@0.3.0 --rename gpui-kit`, which also writes
  the `Cargo.lock` that `add` reads). Then `add <name> --stack gpui-ce --json` at its root brings the base item first,
  then the files, the crates, the French texts and the registration lines, each once; its `native` gives the toolkit,
  the crates added and the number of texts. Declare in `src/main.rs` `mod controls;`, the base's `accent`, `i18n` and
  `theme` under `#[allow(dead_code)]`, and `mod ai;` once an agent component is there, then build. The registry's
  README gives every step (`registry/README.md`, "Installing a gpui-ce component").
- gpui's 24 base components install the same way into a Rust project that depends on `gpui-kit` 0.12 (`cargo add
  gpui-kit@0.12.0`, and `cargo add gpui-kit@0.12.0 --dev --features test-support` for the tests the dialog and the
  tooltip carry): `add <name> --stack gpui --json`. Declare `mod controls;` and the base's `accent`, `i18n` and
  `theme` under `#[allow(dead_code)]`, then build. The registry's README gives every step (`registry/README.md`,
  "Installing a gpui component").
- slint's components install the same way into a Rust project on Slint 1.19.1 made otherwise (`slint = "=1.19.1"`
  locked in `Cargo.lock`, `slint-build` at the same version): `add <name> --stack slint --json`. Their `.slint` files
  go into `ui/components/`, their export lines into `ui/components.slint`, their French texts into the gettext
  catalogue named after the package. Then compile `ui/app.slint` in `build.rs` and declare the base's modules; the
  registry's README gives every step (`registry/README.md`, "Installing a slint component").
- In a Python project made otherwise (set up with uv, PySide6 6.12 locked in `uv.lock`), pyside's components install
  the same way: `add <name> --stack pyside --json` at its root. The files go into the project's package
  (`src/<package>/`), the texts into the TOML tables of `locales/en.toml` and `fr.toml`, a control of the style into
  `qml/AppStyle/qmldir`, and `native.pip` lists the Python packages added. Then wire the base as its `docs` say
  (`ui.use_style()`, `ui.expose(...)`, a `ThemedWindow`); the registry's README gives every step ("Installing a pyside
  component").
- zgx's components, in Luau, install the same way into a Rust app on zgx made otherwise: zgx's crates from git at the
  template's rev with its patches (so that `Cargo.lock` locks zgx 0.1.x), `ui/.luaurc` naming `ds`, then `add <name>
  --stack zgx --json`. Their files go into `ui/ds/`, their lines into `ui/ds/components.luau`, which scripts require
  (`require("@ds/components")`, `setup()` first), and their words, English and French, into `ui/locales/*.json` by
  key. The registry's README gives every step (`registry/README.md`, "Installing a zgx component").
- dioxus's components install the same way into a Rust project on Dioxus 0.7.10 made otherwise (its desktop
  features, locked in `Cargo.lock`): `add <name> --stack dioxus --json`. Each component is an `rsx!` file and its style
  sheet in `src/components/`, its lines go into `src/components/mod.rs`, its French texts into `locales/fr.toml`.
  Declare `mod components;` and `#[allow(dead_code)] mod i18n;`, and put
  `components::TOKENS`, `components::style()` and `components::scripts()` in the page's head; the registry's README
  gives every step ("Installing a dioxus component").
- winui's components install the same way into a WinUI 3 project in C# made otherwise (`Nullable` and
  `ImplicitUsings` on, `Microsoft.WindowsAppSDK` from 2.7 to below 3.0, asked for by the `.csproj` or the
  `Directory.Packages.props` above it): `add <name> --stack winui --json`, run in the folder of the `.csproj`. Their
  C# and XAML name the project by its root namespace; the table, the toast and the empty state bring a control of
  their own in `Controls/`, the button, the card and the separator a dictionary of their look in `Styles/` with its
  line in `App.xaml`, and the 18 others are WinUI's own controls in the base's theme, which bring no file. Their texts
  go into both `Resources.resw`. Then merge `Styles/Theme.xaml` last into `App.xaml`, call `AccentService.Apply(null)`
  at launch and `Localizer.Current.SetLanguage("auto")`; the registry's README gives every step ("Installing a winui
  component").
- egui's components install the same way into a Rust project on eframe 0.38.0 made otherwise (`cargo add
  eframe@=0.38.0`, and `cargo add egui_kittest@=0.38.0 --dev --features eframe` for the tests the components carry):
  `add <name> --stack egui --json`. Each component is a file in `src/widgets/`, its lines go into `src/widgets.rs`,
  its French texts into `locales/fr.toml`; the check box, the separator and the collapsible are egui's own widgets in
  the base's theme and bring no file. Declare `mod widgets;` and the base's `i18n`, `icons` and `theme` under
  `#[allow(dead_code)]`, then call `theme::apply` once the context is made; the registry's README gives every step
  ("Installing an egui component").
- ratatui's components, the first of a terminal template, install the same way into a Rust project on Ratatui 0.30
  made otherwise (`cargo add ratatui@0.30.2`, whose default features bring crossterm): `add <name> --stack ratatui
  --json`. A base component is a file in `src/components/`, its line goes into `src/components/mod.rs`; an agent
  component is a file in `src/agent/`, with the conversation's model (`agent-model`), its line in `src/agent/mod.rs`,
  the symbols it draws in `src/symbols.rs` and its French texts in `locales/fr.toml`. Declare `mod components;`, the
  base's `i18n`, `symbols`, `text` and `theme` under `#[allow(dead_code)]`, and `mod agent;` the same way once an agent
  component is there, then draw with `theme::Theme::new(dark, depth, ascii)`; the registry's README gives every step
  ("Installing a ratatui component").
- terminalgui's components install the same way into a C# project on .NET 10 and Terminal.Gui 2.6 made otherwise
  (`Nullable` and `ImplicitUsings` on, `Terminal.Gui` from 2.6.0 to below 2.7.0, asked for by the `.csproj` or the
  `Directory.Packages.props` above it): `add <name> --stack terminalgui --json`, run in the folder of the `.csproj`.
  Their C# names the project by its root namespace; a base component is a file in `Components/`, an agent component a
  file in `Agents/Components/` with the conversation's model (`agent-model`, in `Agents/`) and its texts in
  `Locales/agents.en.json` and `agents.fr.json`. Embed `Theming\*.json` and `Locales\*.json` under the name of their
  file, then draw with `new Theme(dark, depth, ascii)` and call `theme.Symbols.Apply()`; the registry's README gives
  every step ("Installing a terminalgui component").
- textual's components install the same way into a Python terminal app made otherwise (set up with uv, Textual 8.2
  locked in `uv.lock`: `uv add "textual>=8.2.8,<8.3"`): `add <name> --stack textual --json` at its root. The files
  go into the project's package; a base component is a module in `components/`, its import goes into
  `components/__init__.py`, its rules into `components.tcss` and the texts of the keys it answers into both
  catalogues; an agent component is a module in `agents/`, with the conversation's model (`agent-model`), its rules in
  `agents/agents.tcss`. Register `theme.all_themes()` in the app, choose one with `theme.theme_name(mode, ansi)`,
  load `components.STYLESHEET` (and `agents.STYLESHEET`) in `CSS_PATH` and give the app its `symbols`; the registry's
  README gives every step ("Installing a textual component").
- bubbletea's components install the same way into a Go module made otherwise, whose `go.mod` requires Bubble Tea 2.2
  or a later v2 (`go get charm.land/bubbletea/v2@v2.2.0`): `add <name> --stack bubbletea --json` at its root, then
  `go mod tidy`. A base component is a file and its test in `internal/components/`, an agent component a file and its
  test in `internal/agent/` with the conversation's model (`agent-model`) and its texts in
  `internal/i18n/locales/agents.en.json` and `agents.fr.json`; the files import each other by the module's path, which
  `add` reads in `go.mod`, and the components drawn on Bubbles require `charm.land/bubbles/v2` there. Draw with
  `theme.New(dark, depth, theme.SymbolsFor(ascii))` and give the program `depth.Profile()`; the registry's README
  gives every step ("Installing a bubbletea component").
- ink's components install the same way into a Node package in TypeScript made otherwise, whose `package.json` asks
  for Ink 8 (`npm install "ink@^8.0.0"`; `"type": "module"`, and in `tsconfig.json` `"module": "nodenext"`,
  `"jsx": "react-jsx"`, `"resolveJsonModule": true`): `add <name> --stack ink --json` at its root. A `package.json`
  alone does not make a native project, so `--stack` (or `--registry`) is needed. The base adds `react` to the
  `dependencies` of `package.json` (the answer says `"reinstall": true`: run `npm install`); a base component is a
  file in `src/components/`, an agent component a file in `src/agent/components/`, with the conversation's model
  (`agent-model`, in `src/agent/`) and its texts merged by key into `src/i18n/en.ts` and `fr.ts`. Wrap the app in
  `<UiContext.Provider value={{ theme: makeTheme(mode, depth), sym: UNICODE, t: translator(language), language }}>`;
  a component takes the keys while its `focused` property is true. The registry's README gives every step
  ("Installing an ink component").
- Templates without components one by one bring their pieces with their modules: `add <module>`.

## The components of each template

<!-- create-bodyshell docs: components -->
### angular

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | controls | A notice set apart in the page: an icon, a title, a description and room for an action in its corner. |
| `avatar` | controls | A person or an agent as a small picture: the image, or the initials on a quiet fill while it loads and where there is none. |
| `badge` | core | A small label in a pill for a status, a count or a tag: filled with the accent, quiet (neutral), outlined, bare until hovered, or tinted with the success, warning or danger colour. |
| `button` | core | A button in six looks (filled, outlined, quiet, bare, danger, link) and four sizes, each with a square version for an icon alone. It sinks by a pixel when pressed, unless it opens a popup. |
| `card` | controls | The card a screen is built from: a header with a title, a quiet line and an action, the content and a footer. After the Card of affectUI (MIT) and of shadcn/ui. |
| `checkbox` | controls | A checkbox whose check draws itself, with a state for "some of them", and its label beside it. |
| `collapsible` | controls | A block that folds: a trigger and a panel whose height opens and shuts. After the Collapsible of beUI (MIT). |
| `confirm-dialog` | controls | A dialog that asks before an action that changes things for good, and closes once the action succeeds. |
| `dialog` | controls | A window over the dimmed and blurred page: a title, a description, the content and a footer for the actions, with a close button in the corner. |
| `dropdown-menu` | core | A menu that drops from a button: items, check boxes and radio choices, groups under a label, separators and shortcuts. The highlight glides from item to item as the pointer or the arrow keys move. |
| `empty-state` | controls | What a list, a search or a page says while it has nothing to show: a sign, a title, a line and what to do next. After the Empty State of affectUI (MIT). |
| `form-field` | controls | A field of a form: its label or legend, "(optional)" when it may stay empty, a description, and what is wrong with its answer. |
| `glass-accordion` | glass | An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room. |
| `glass-accordion-tiles` | glass | An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. |
| `glass-action-button` | glass | A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done. |
| `glass-badge` | glass | A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass. |
| `glass-button` | glass | A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held pointer a little and swings back. |
| `glass-button-group` | glass | A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused. |
| `glass-card` | glass | A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. |
| `glass-checkbox` | glass | A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round. |
| `glass-dialog` | glass | A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. |
| `glass-dropdown-menu` | glass | A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass. |
| `glass-input` | glass | A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back. |
| `glass-menu` | glass | A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes. |
| `glass-popover` | glass | A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back. |
| `glass-search` | glass | A search field of liquid glass on a GlassStage. |
| `glass-select` | glass | A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards. |
| `glass-slide-to-confirm` | glass | Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done. |
| `glass-slider` | glass | A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves. |
| `glass-stage` | glass | A stage for liquid glass: its content is what the glass lies over, and the glass components inside it draw on one canvas over a picture of it in WebGL2. The glass bends, magnifies and frosts it. |
| `glass-swap` | glass | A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. |
| `glass-sweep` | glass | A glass button that turns its GlassStage behind a wave of colour. |
| `glass-switch` | glass | A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands. |
| `glass-tabs` | glass | A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands. |
| `glass-toast` | glass | Toasts of liquid glass on a GlassStage: news that arrives on the stage. |
| `icon` | core | An icon of Lucide, drawn inside an `<svg>` that takes the colour of the text around it and the size its classes give it. |
| `input` | controls | A one-line text field: outlined, ringed while it has the focus, and edged in red when `aria-invalid` says its value is wrong. A directive on a native `<input>`. |
| `kbd` | core | A key of the keyboard, as a list's foot or a line names it; hidden on a small screen, which has no keyboard to speak of. |
| `label` | controls | The name of a field, on one line with an icon or a control when it holds one, dimmed when its field or group is disabled. A directive on a native `<label>`. |
| `list` | controls | A list of items to choose from: one, or several with `multiple`, the chosen ones in the theme's accent. |
| `native-select` | core | The system's own select, styled like the fields: a box with a chevron, as wide as its longest option, in two sizes, and a `ghost` look with no border until hovered. |
| `popover` | controls | A floating card that opens beside its trigger, for more than a hint: a short form, details or a list. |
| `progress` | controls | How far something is: a bar, which runs from side to side while the end is unknown (`indeterminate`), and a ring for a small place. After the progress marks of affectUI and beUI (MIT). |
| `radio-group` | controls | One choice among a few, all in sight: round buttons in a group, each with its label and an optional line under it. |
| `scroll-area` | controls | A region that scrolls under thin bars of the theme, reached by the Tab key and scrolled by the arrows as by the wheel; name it with `aria-label`. |
| `separator` | controls | A thin line between two parts of a screen, across or down (`orientation`). A directive on an `<hr>` or a `<div>`, which a screen reader hears as a separator. |
| `skeleton` | controls | A grey shape where content will stand, pulsing while it loads. After the Skeleton of affectUI (MIT) and of shadcn/ui. A directive on a `<div>` that its classes size. |
| `slider` | controls | A value within a range: its name, the value beside it and a track that fills up to the thumb, in steps. |
| `sliding-marker` | controls | A marker under the chosen option of a row of tabs or of a switch, an underline or a fill behind the label, which slides to the new option when the choice changes. |
| `spinner` | controls | A turning circle that says something is loading; a screen reader hears the word given in `labels`. |
| `switch` | controls | A switch for a setting that applies at once, with its label before it. |
| `table` | controls | Rows and columns under a header that stays in sight while the rows scroll. A column's header sorts by it, and a row is chosen with the pointer or the arrow keys. |
| `tabs` | controls | Tabs over panels, with a marker that slides to the chosen one: a line under it, or a fill behind it. |
| `textarea` | controls | A field for several lines of text, styled like the one-line field. It grows with what is written up to about nine lines (`max-h-48`), then scrolls; a `class` with another `max-h-*` moves that limit. |
| `toast` | controls | A notification that goes away by itself: a title, a line, an action, in an info, success, warning or error look, in a corner of the window. |
| `tooltip` | controls | A short hint beside what the pointer or the focus is on. |

### flutter

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | gallery | InlineAlert, a message inside the page: info, success, warning or error, each with its icon and colour, a title, a text and an optional action. |
| `badge` | core | Material's Badge, as a count on an icon or a small label, in neutral, accent, success, warning and danger looks. |
| `button` | core | Material's FilledButton (primary), FilledButton.tonal (secondary), TextButton (quiet), a FilledButton in the error colours (danger), OutlinedButton and ElevatedButton, with an icon (FilledButton.icon) or alone (IconButton, named by its tooltip); Enter and Space press it. |
| `card` | core | Material's Card in the theme's surface colour (cardTheme), holding a title, content and actions. |
| `checkbox` | core | Material's CheckboxListTile, on, off or mixed (tristate) for a box that stands for others; the label toggles it, Space too. |
| `collapsible` | core | Material's ExpansionTile: a click, Enter or Space opens and closes it, and assistive technology hears whether it is open. |
| `confirm-dialog` | gallery | showConfirmDialog, Material's AlertDialog that asks before an action: the focus on Cancel, the destructive answer in the error colour, Escape as Cancel. |
| `dialog` | core | Material's AlertDialog opened by showDialog: a title, content and actions; the focus stays inside, Escape closes it and the focus goes back to what opened it. |
| `dropdown-menu` | core | Material's PopupMenuButton: items with their shortcuts, a separator (PopupMenuDivider), a checked item (CheckedPopupMenuItem) and a disabled item; the arrows move, Enter chooses, Escape closes it and gives the focus back. |
| `empty-state` | gallery | EmptyState, what a page shows while it has nothing yet: an icon, a title, a text and an optional action. |
| `keyboard-selection` | gallery | KeyboardSelection, what tabs, a list and the rows of a table share: one tab stop for a row of items, the arrows, Home, End and the first letters move the selection, Enter opens it. |
| `list` | gallery | Material's ListTile under KeyboardSelection: one tab stop, the arrows, Home, End and the first letters select, Enter or a double click opens, the selection in the theme's colours. |
| `progress-bar` | core | Material's LinearProgressIndicator with its value in words, or without a value while the total is unknown. |
| `radio-group` | core | Flutter's RadioGroup with Material's RadioListTile: one tab stop for the group, the arrows move the choice. |
| `select` | core | Material's DropdownMenu in select-only mode: Enter, Space or Alt+Down open it, the arrows move, Enter chooses, Escape closes it and keeps the value. |
| `separator` | core | Material's Divider and VerticalDivider, a line between groups, horizontal or vertical. |
| `slider` | core | Material's Slider with a step and its value shown; the arrows move it, and the gallery adds Page Up, Page Down, Home and End. |
| `spinner` | core | Material's CircularProgressIndicator with a label for assistive technology, shown while a task runs; it holds still where the system asks for reduced motion. |
| `switch` | core | Material's SwitchListTile, applied at once; the label toggles it, Space too, and assistive technology hears whether it is on. |
| `table` | gallery | ScrollingTable, built on Material's DataTable: the header stays while the rows scroll, a click on a header sorts by its column, a click or the arrows select a row. |
| `tabs` | gallery | Material's TabBar under KeyboardSelection: one tab stop for the row, the arrows, Home and End go from tab to tab, the selected tab is marked. |
| `text-field` | core | Material's TextField with its label, a placeholder (hintText), a hint (helperText), an error (errorText) and a disabled state, outlined by the theme's inputDecorationTheme. |
| `textarea` | core | Material's TextField on several lines (minLines, maxLines): it grows with its text up to six lines, then scrolls; same label, hint, error and counter as the text field. |
| `toast` | gallery | showToast, Material's SnackBar with an icon for its kind (info, success, warning, error) and an optional action: it goes away by itself, stays while the pointer is on it, never takes the focus and is announced. |
| `tooltip` | gallery | FocusTooltip, Material's Tooltip made to show on keyboard focus as on hover, after a short delay, and to hide with Escape. |

### react

| Component | Module | What it is |
| --- | --- | --- |
| `accordion` | controls | A list of headings that each fold open onto their content, one at a time or several at once (`multiple`), by pointer or keyboard. After the AppAccordion of the Bodyshell Vue template, on Base UI. |
| `agent-activity` | agents | What an agent did on the way to its answer, as one quiet log: thoughts, searches, files read, tools called. |
| `alert` | controls | A notice set apart in the page that informs or reports a success, a warning or an error, each in its colour: an icon, a title, a description and room for an action in its corner. |
| `answer-context` | agents | The cited passages belong to the answer. Removing files only affects the next message. |
| `attachments` | agents | The files joined to a message: as tiles with a preview, as chips in a line of text, or as rows with their details. |
| `avatar` | controls | A person or an agent as a small picture: the image, or the initials on a quiet fill while it loads and where there is none. |
| `badge` | core | A small label in a pill for a status, a count or a tag: filled, quiet, outlined, bare until hovered, in the success, warning or danger colour, or as a link. |
| `breadcrumb` | controls | Where the page sits in the site: the path from the root as links separated by arrows, the last one being the page on screen. With `max`, the middle levels fold into a menu behind an ellipsis. |
| `button` | core | A button in six looks (filled, outlined, quiet, bare, danger, link) and four sizes, each with a square version for an icon alone. It sinks by a pixel when pressed, unless it opens a popup. |
| `calendar` | controls | A month of days to pick one from, or a range with two picks. The names, the first day of the week and the heading follow the language. |
| `card` | controls | The card a screen is built from: a header with a title, a quiet line and an action, the content and a footer. After the Card of affectUI (MIT) and of shadcn/ui. |
| `checkbox` | controls | A checkbox whose check draws itself, with a state for "some of them". After the Checkbox of affectUI (MIT), on Base UI. |
| `checkpoint` | agents | A point of the conversation that can be gone back to: a line across the thread with a bookmark, what the point holds, and a button that restores the work as it stood there. |
| `citations` | agents | An answer tied to its sources: small numbered marks in the text, and under it a list that folds. A press on a mark opens the list and picks out its source. |
| `code-block` | agents | Code to read and to copy: a header with the file's name or the language and a copy button, line numbers, lines picked out, long lines that scroll inside, and a small built-in colorizer. |
| `collapsible` | controls | A block that folds: a trigger and a panel whose height opens and shuts. The conversation components fold their details with it. After the Collapsible of beUI (MIT), on Base UI. |
| `color-picker` | core | A colour chosen from a swatch button that opens a card: an area for saturation and brightness, sliders for the hue and (with `alpha`) the opacity, a field for hex or `rgb()`, and named presets. |
| `combobox` | controls | A field that picks one option from a list: a labelled box where typing filters the choices, a button that shows them all, a check on the option chosen, and a line when nothing matches. |
| `command-palette` | controls | A command palette in a dialog: a search box over commands in groups, each with an icon and its shortcut keys. |
| `confirm-dialog` | controls | A dialog that asks before an action that changes things for good, and closes once the action succeeds. |
| `context-menu` | controls | A menu opened by right click, long press, Menu or Shift+F10. It supports submenus, checkboxes, radio groups and explanations for disabled actions. |
| `context-meter` | agents | How full the model's context is: a small ring and a percentage, which open onto what fills it, part by part, and a button to compact it. The ring warns as the limit nears. |
| `data-table` | controls | A table of rows and columns under a header row: columns aligned to the start, centre or end, an optional caption, and a line saying so when there are no rows. |
| `date-picker` | controls | A button that shows a date, or a range of dates, and opens a calendar to pick it. |
| `dialog` | controls | A window over the dimmed and blurred page: a title, a description, the content and a footer for the actions, with a close button in the corner. The close buttons take their words from `labels`. |
| `dropdown-menu` | core | A menu that drops from a button: items, check boxes and radio choices, groups under a label, separators and shortcuts. The highlight glides from item to item as the pointer or the arrow keys move. |
| `dropzone` | controls | An area to drop files on, which also opens the file picker with a click, Enter or Space. |
| `edit-approval` | agents | Review one proposed edit, decide once, then show only the matching tool result. |
| `empty-state` | controls | What a list, a search or a page says while it has nothing to show: a sign, a title, a line and what to do next. After the Empty State of affectUI (MIT). |
| `file-diff` | agents | A change to a file: its name, how many lines came and went, and the lines themselves with their old and new numbers, added ones on a green ground and removed ones on a red one. |
| `file-tree` | agents | The files a run touched, as a folder tree: folders open and shut, each file says how many lines it gained and lost, and a folder sums up its files. The arrow keys walk the tree as in a file explorer. |
| `form-field` | controls | A field of a form: its label or legend, "(optional)" when it may stay empty, a description, and what is wrong with its answer. |
| `generation-composer` | generate | The bar that asks for a generation: the prompt, the mode, the model, the parameters and the Generate button with the cost before sending. |
| `generation-params` | generate | The parameters of a generation in compact chips: aspect ratio, resolution, duration, number of outputs, seed and frame rate. |
| `generation-presets` | generate | Presets of a generation: camera moves, and styles that each carry a weight. |
| `generation-queue` | generate | The generation jobs in progress and done, shown the same for every provider. |
| `glass-accordion` | glass | An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room. |
| `glass-accordion-tiles` | glass | An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. |
| `glass-action-button` | glass | A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done. |
| `glass-badge` | glass | A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass. |
| `glass-button` | glass | A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held pointer a little and swings back. |
| `glass-button-group` | glass | A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused. |
| `glass-card` | glass | A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. |
| `glass-checkbox` | glass | A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round. |
| `glass-dialog` | glass | A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. |
| `glass-dropdown-menu` | glass | A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass. |
| `glass-input` | glass | A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back. |
| `glass-menu` | glass | A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes. |
| `glass-popover` | glass | A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back. |
| `glass-search` | glass | A search field of liquid glass on a GlassStage. |
| `glass-select` | glass | A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards. |
| `glass-slide-to-confirm` | glass | Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done. |
| `glass-slider` | glass | A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves. |
| `glass-stage` | glass | A stage for liquid glass: its children are what the glass lies over, and the glass components inside it draw on one canvas over a picture of them in WebGL2. The glass bends, magnifies and frosts it. |
| `glass-swap` | glass | A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. |
| `glass-sweep` | glass | A glass button that turns its GlassStage behind a wave of colour. |
| `glass-switch` | glass | A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands. |
| `glass-tabs` | glass | A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands. |
| `glass-toast` | glass | Toasts of liquid glass on a GlassStage: news that arrives on the stage. |
| `hover-card` | controls | A card of richer content that opens beside an element, most often a link, when the pointer rests on it or the focus comes, after a short delay, on the side chosen. |
| `input` | controls | A one-line text field: outlined, ringed while it has the focus, and edged in red when `aria-invalid` says its value is wrong. |
| `kanban` | controls | A board of columns whose cards the user moves, within a column and from one to another, by dragging a handle or from the keyboard. |
| `kbd` | core | A key of the keyboard, as a list's foot or a line names it; hidden on a small screen, which has no keyboard to speak of. |
| `label` | controls | The name of a field, on one line with an icon or a control when it holds one, dimmed when its field or group is disabled. |
| `list` | controls | A list of items to choose from, one at a time or several (`multiple`): the arrows, Home, End and first letters move, Enter or a double click opens. The selection shows in the accent colour. |
| `media-shortcuts` | media | The keyboard shortcuts of a player, and the sheet that lists them. |
| `message` | agents | A turn of a conversation: who it is from sets its side, a bubble or plain text holds what was said, with an avatar, a header and a footer around it. |
| `message-actions` | agents | What can be done with an answer, in a quiet row under it: copy, try again, say whether it helped. After the Message Actions of affectUI and the Streaming Response of beUI (MIT). |
| `message-branches` | agents | A reply that was asked again has several versions: two arrows step through them, around the place of the one in view ("2 / 3"). Nothing is drawn while there is a single version. |
| `message-queue` | agents | The messages typed while a reply was still being written: they wait in a stack over the input, in the order they will be sent, and each can be sent at once, taken back into the input or dropped. |
| `message-scroller` | agents | The transcript's box: it stays at the latest turn while an answer streams, lets go as soon as the reader scrolls up, and offers a button back to the end. After the Message Scroller of beUI (MIT). |
| `mini-calendar` | controls | A strip of a few days to pick one from, a week by default, under the name of their month, with arrows that move on by as many days. |
| `model-picker` | generate | The generation models of a catalogue, with what each one makes and its price: the modes, the longest output, the highest resolution. |
| `model-selector` | agents | Two controls side by side: one picks the model, in a list that a field filters and that groups the models by provider under their marks; the other picks how hard the model thinks. |
| `native-select` | core | The system's own select, styled like the fields: a box with a chevron, as wide as its longest option, in two sizes, and a `ghost` look with no border until hovered. Its options can be grouped. |
| `notification-center` | controls | A bell that counts the unread notifications and opens their list beside it. |
| `notification-list` | controls | The notifications received, grouped by day with the newest first: each with its icon, its time, its text and its actions. |
| `number-field` | controls | A number field with its label: minus and plus buttons around the figure, bounds and a step, a number format (percent, currency…) and a hint under it. |
| `pagination` | controls | Page buttons for a long list: previous and next, the first and last page, the numbers around the current one, and an ellipsis for each gap. After the AppPagination of the Bodyshell Vue template. |
| `pin-input` | controls | A code typed one character per cell: six cells by default, digits only by default, the focus moving on as each is filled; pasting fills them all. With `mask`, what is typed is hidden. |
| `popover` | core | A floating card that opens beside its trigger, for more than a hint: a short form, details or a list. Where it is shown as a sheet, a backdrop dims the page behind it. |
| `progress` | controls | How far something is: a bar, which runs from side to side while the end is unknown (`value` null), and a ring for a small place. |
| `prompt-input` | agents | Where a prompt is written: a field that grows with its text, a menu to add something, a choice of model, and a send button that becomes a stop button while an answer is on its way. |
| `provider-icon` | agents, usage | The mark of a model provider or of a coding tool: OpenAI, Claude, Gemini, Cursor… beside a model's name, a usage bar or a menu entry. |
| `questionnaire` | agents | The agent stops to ask: a question, a few answers to pick from, and room for another answer in the reader's words. Once answered, the card folds to a receipt of the question and the choice. |
| `quota-banner` | usage | What is left of an allowance, when it comes back and the way to get more. The count and the bar turn amber near the limit and red once nothing is left. |
| `radio-group` | controls | A set of radio buttons to choose one option: each has a label and an optional line under it, laid out in a column or in a row. After the RadioGroup of the Bodyshell Vue template, on Base UI. |
| `rating` | controls | A row of stars to rate with, five by default, by pointer or arrow keys; the stars up to the one pointed at light up. Choosing the current rating again clears it (with `clearable`). |
| `reasoning` | agents | The model's reasoning, folded under one line. |
| `reference-slots` | generate | The references of a generation in named slots: the start and end frames, or a character, a style and a subject, as the mode proposes. |
| `reply-session` | agents | A simulated continuation from a saved tool result, with one queue for both replies. |
| `resizable` | core | A group of panels that handles resize, side by side or stacked: each panel is sized in pixels or shares the room left, between a least and a most size, and some fold away. |
| `response-stream` | agents | An answer as it arrives: the text so far, in paragraphs, with the newest words fading in and a caret at the end while it streams. A screen reader hears it once, when it is complete. |
| `rich-text-editor` | editor | A rich text editor on Tiptap (MIT), which takes and gives Markdown. |
| `run-activity` | agents | One activity log per run. Use the conversation, branch and run IDs as the key. Calls keep their own IDs, even when two tasks use the same tool at once. |
| `scroll-area` | controls | A region that scrolls under thin bars of the theme, which show while the pointer is over it or it moves. After the Scroll Area of affectUI (MIT), on Base UI. |
| `segmented-control` | controls | A strip of side-by-side choices where exactly one is on, to switch a view or a mode in place; unlike tabs, it holds no panels. The arrow keys move the choice. |
| `separator` | controls | A thin line between two parts of a screen, across or down (`orientation`). |
| `sheet` | controls | A panel that slides over the page from the right, the left, the top or the bottom: a title, a close button, a line of description, the content and a footer. It shuts on Escape or a click outside. |
| `skeleton` | controls | A grey shape where content will stand, pulsing while it loads. After the Skeleton of affectUI (MIT) and of shadcn/ui. |
| `slider` | controls | A slider to pick a number between two bounds, by steps: a track filled up to the thumb, moved by pointer or arrow keys. After the SliderControl of the Bodyshell Vue template, on Base UI. |
| `sliding-marker` | controls | A marker under the chosen option of a row of tabs or of a switch, an underline or a fill behind the label, which slides to the new option when the choice changes. |
| `sortable-list` | controls | A list whose items the user puts in order, by dragging a handle or from the keyboard: Space lifts an item, the arrows move it, Space drops it and Escape puts it back where it was. |
| `spinner` | controls | A turning circle that says something is loading; a screen reader hears the word given in `labels`. |
| `stack-trace` | agents | A failure and where it happened: the kind of error and its message, then the calls that led to it, read from the raw trace. |
| `stepper` | controls | The steps of a task in order: numbered markers joined by lines, each with a title and a line of detail, and a check on the steps done. |
| `suggestions` | agents | What to ask next, as a row of chips under an answer or over an empty conversation. |
| `switch` | controls | A switch for a setting that applies at once. After the Switch of affectUI (MIT), on Base UI. |
| `tabs` | controls | Tabs over panels, with a marker that slides to the chosen one: a line under it, or a fill behind it. After the Tabs of beUI (MIT), on Base UI. |
| `tags-input` | controls | A field that turns what is typed into tags, each with a button to remove it. Enter or a comma adds a tag, leaving the field or pasting does too, and Backspace in the empty field removes the last one. |
| `terminal` | agents | A command the agent runs and what it prints: the output arrives line by line with its colours, the view follows it while the reader stays at the bottom, and the heading ends on the exit code. |
| `test-results` | agents | A test run by the agent: how many tests passed, failed and were skipped, a bar in the same shares, then each suite with its tests. |
| `textarea` | controls | A field for several lines of text, styled like the one-line field. It grows with what is written up to `max-h-48`, about nine lines, then scrolls; give it another `max-h-*` to change that height. |
| `thinking-loader` | agents | "The model is working", in one line: a spinner and a label under a sweeping light, which walks through phases (Thinking, Searching, …) and settles on a check and the time it took. |
| `timeline` | media | A multitrack timeline: tracks with mute, solo and lock, and clips to drag, trim, split, copy and paste, with snapping, zoom and scrolling at the edges. |
| `toast` | controls | The short notices that appear over the page to say something happened: information, success, a warning or an error, each with an icon, an optional action and a close button. |
| `todo-list` | agents | An agent's plan as a list of tasks: waiting, under way, done or dropped. A ring in the header fills as tasks are done, and the list folds once they all are. |
| `toggle-button` | controls | A button that stays pressed: it holds a label or an icon, and its look shows whether it is on or off, by a ring as well as a tint. After the ToggleButton of the Bodyshell Vue template, on Base UI. |
| `tool-approval` | agents | An agent asks before it acts: what it wants to do, with which tool and which values, and three answers: once, always, no. Answered, the card folds to one line that stays in the conversation. |
| `tool-call` | agents | A tool call in one line: the tool's name, what it does, how it went and how long it took. The line folds open to the arguments and the result, with a copy button, and to the error with a retry. |
| `tooltip` | controls | A short hint beside what the pointer or the focus is on. One provider around the application lets a second hint open at once after a first. After the Tooltip of affectUI and of beUI (MIT), on Base UI. |
| `transport-bar` | media | The bar that drives a player, video or sound. |
| `upload-list` | controls | The list of files being uploaded, each with its size, where it stands and its actions. |
| `usage-meter` | usage | How much of an allowance is spent: a wide bar whose spent part is solid and whose remainder is hatched, with a mark for the expected pace and a tag for the time left before the allowance comes back. |

### solid

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | controls | A notice set apart in the page that informs or reports a success, a warning or an error, each in its colour: an icon, a title, a description and room for an action in its corner. |
| `avatar` | controls | A person or an agent as a small picture: the image, or the initials on a quiet fill while it loads and where there is none. |
| `badge` | core | A small label in a pill for a status, a count or a tag: filled, quiet, outlined, bare until hovered, or in the success, warning or danger colour. |
| `button` | core | A button in six looks (filled, outlined, quiet, bare, danger, link) and four sizes, each with a square version for an icon alone. It sinks by a pixel when pressed, unless it opens a popup. |
| `card` | controls | The card a screen is built from: a header with a title, a quiet line and an action, the content and a footer. After the Card of affectUI (MIT) and of shadcn/ui. |
| `checkbox` | controls | A checkbox whose check draws itself, with a state for "some of them", and its label beside it. After the Checkbox of affectUI (MIT), on Kobalte's Checkbox: Space ticks it, a click on its label too. |
| `collapsible` | controls | A block that folds: a trigger and a panel whose height opens and shuts. After the Collapsible of beUI (MIT), on Kobalte's Collapsible: the trigger is a button, Enter and Space fold it. |
| `confirm-dialog` | controls | A dialog that asks before an action that changes things for good, and closes once the action succeeds. |
| `dialog` | controls | A window over the dimmed and blurred page: a title, a description, the content and a footer for the actions, with a close button in the corner. |
| `dropdown-menu` | core | A menu that drops from a button: items, check boxes and radio choices, groups under a label, separators and shortcuts. The highlight glides from item to item as the pointer or the arrow keys move. |
| `empty-state` | controls | What a list, a search or a page says while it has nothing to show: a sign, a title, a line and what to do next. After the Empty State of affectUI (MIT). |
| `form-field` | controls | A field of a form: its label or legend, "(optional)" when it may stay empty, a description, and what is wrong with its answer. |
| `glass-accordion` | glass | An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room. |
| `glass-accordion-tiles` | glass | An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. |
| `glass-action-button` | glass | A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done. |
| `glass-badge` | glass | A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass. |
| `glass-button` | glass | A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held pointer a little and swings back. |
| `glass-button-group` | glass | A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused. |
| `glass-card` | glass | A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. |
| `glass-checkbox` | glass | A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round. |
| `glass-dialog` | glass | A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. |
| `glass-dropdown-menu` | glass | A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass. |
| `glass-input` | glass | A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back. |
| `glass-menu` | glass | A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes. |
| `glass-popover` | glass | A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back. |
| `glass-search` | glass | A search field of liquid glass on a GlassStage. |
| `glass-select` | glass | A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards. |
| `glass-slide-to-confirm` | glass | Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done. |
| `glass-slider` | glass | A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves. |
| `glass-stage` | glass | A stage for liquid glass: its children are what the glass lies over, and the glass components inside it draw on one canvas over a picture of them in WebGL2. The glass bends, magnifies and frosts it. |
| `glass-swap` | glass | A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. |
| `glass-sweep` | glass | A glass button that turns its GlassStage behind a wave of colour. |
| `glass-switch` | glass | A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands. |
| `glass-tabs` | glass | A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands. |
| `glass-toast` | glass | Toasts of liquid glass on a GlassStage: news that arrives on the stage. |
| `input` | controls | A one-line text field: outlined, ringed while it has the focus, and edged in red when `aria-invalid` says its value is wrong. |
| `kbd` | core | A key of the keyboard, as a list's foot or a line names it; hidden on a small screen, which has no keyboard to speak of. |
| `label` | controls | The name of a field, on one line with an icon or a control when it holds one, dimmed when its field or group is disabled. |
| `list` | controls | A list of items to pick from, one or several, each with an optional icon, a line under it and a detail at its end; the selection shows in the theme's accent. |
| `native-select` | core | The system's own select, styled like the fields: a box with a chevron, as wide as its longest option, in two sizes, and a `ghost` look with no border until hovered. |
| `popover` | controls | A floating card that opens beside its trigger, for more than a hint: a short form, details or a list. On Kobalte's Popover: the focus moves into it, Escape or a click outside closes it. |
| `progress` | controls | How far something is: a bar, which runs from side to side while the end is unknown (`indeterminate`), and a ring for a small place. |
| `radio-group` | controls | One choice among a few, all in sight: a label over radio buttons, each with a line under it if need be, in a column or in a row, then a hint and what is wrong with the answer. |
| `scroll-area` | controls | A region that scrolls under thin bars of the theme, reached by the Tab key and scrolled by the arrows as by the wheel; name it with `aria-label`. |
| `separator` | controls | A thin line between two parts of a screen, across or down (`orientation`). On Kobalte's Separator. |
| `skeleton` | controls | A grey shape where content will stand, pulsing while it loads. After the Skeleton of affectUI (MIT) and of shadcn/ui. |
| `slider` | controls | A value within a range, by steps: its label and its value over a track filled up to the thumb, one thumb per value (two make a range). |
| `sliding-marker` | controls | A marker under the chosen option of a row of tabs or of a switch, an underline or a fill behind the label, which slides to the new option when the choice changes. |
| `spinner` | controls | A turning circle that says something is loading; a screen reader hears the word given in `labels`. |
| `switch` | controls | A switch for a setting that applies at once, with its label before it. After the Switch of affectUI (MIT), on Kobalte's Switch: Space turns it, a click on its label too. |
| `table` | controls | Rows and columns under a header that stays in sight while the rows scroll. A click on a column's header sorts the rows by it, a second click the other way. |
| `tabs` | controls | Tabs over panels, with a marker that slides to the chosen one: a line under it, or a fill behind it. |
| `textarea` | controls | A field for several lines of text, styled like the one-line field. It grows with what is written up to `max-h-48`, about nine lines, then scrolls; give it another `max-h-*` to change that height. |
| `toast` | controls | Notifications that go away by themselves after a few seconds: information, success, a warning or an error, with an icon, a title, a text and an action if need be. |
| `tooltip` | controls | A short hint beside what the pointer or the focus is on. After the Tooltip of affectUI and of beUI (MIT), on Kobalte's Tooltip: it opens on hover and on keyboard focus, and Escape closes it. |

### svelte

| Component | Module | What it is |
| --- | --- | --- |
| `accordion` | controls | A list of titles that each open their content below them, one at a time or several with `multiple`; a second click closes. |
| `alert` | controls | A message set apart from the page (information, success, warning or danger): an icon, a title, a text and optional actions. A warning or a danger interrupts a screen reader; the rest waits its turn. |
| `avatar` | controls | A picture of a person or a thing, with their initials (or a figure) while it loads or when there is none. |
| `badge` | controls | A small rounded label (a state, a count, a tag), neutral, accented, outlined or in a state's colour; an icon put in it is sized to the text. |
| `breadcrumb` | controls | The path from the root to the page on screen, as links. With `max`, the levels in the middle fold into a menu that opens on a click or Enter; arrow keys move through it. |
| `button` | controls | A button in four looks (primary, outline, ghost, danger) and three sizes; any attribute of a <button> passes through (onclick, disabled, aria-label…). |
| `card` | controls | A framed group in the theme's surface colour: a title (with an optional icon and a line under it), its content and, at the bottom, optional actions. |
| `checkbox-control` | controls | A checkbox with its label to the right; a click on the label or Space ticks it. |
| `collapsible` | controls | A title that opens or closes the content under it, on a click, Enter or Space; its arrow turns to show which. |
| `combo-box` | controls | A labelled field that searches a list of choices: typing narrows the list, the arrow keys move in it, Enter picks, Escape closes it. A click on the field or its chevron opens the whole list. |
| `command-palette` | controls | A searchable list of commands in a dialog, opened by a shortcut such as Ctrl+K. |
| `confirm-dialog` | controls | A dialog that asks to confirm an action, with a confirm and a cancel button. Unlike AppDialog it does not close on a click outside: it waits for an answer. |
| `context-menu` | controls | A menu of actions that opens on a right click, a long press or the Menu key over an area. Arrow keys move, Enter picks, Escape closes; `onselect` hears the id of the action picked. |
| `data-table` | controls | A table of rows under column headings, with a line of text when there are no rows. |
| `dialog` | core | A modal dialog with a title, a close button, a body and an optional footer. Focus stays inside while it is open; Escape or a click on the backdrop closes it. |
| `dropdown-menu` | controls | A menu of actions opened by its trigger (a click, Enter, Space or the down arrow). Arrow keys move, Enter picks, Escape closes; `onselect` hears the id of the action picked. |
| `empty-state` | controls | What a list or a page shows while it has nothing in it: an icon, a title, a line of explanation and buttons to get started. |
| `glass-accordion` | glass | An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room. |
| `glass-accordion-tiles` | glass | One tile of a GlassAccordionTiles: its question; the `panel` snippet draws its answer. |
| `glass-action-button` | glass | A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done. |
| `glass-badge` | glass | A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass. |
| `glass-button` | glass | A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held pointer a little and swings back. |
| `glass-button-group` | glass | A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused. |
| `glass-button-group-body` | glass | One body of glass in a GlassButtonGroup: the items inside it swell, follow and light as one piece. Inverse glass takes the text colour, surface glass the card's, clear glass the stage's tint. |
| `glass-button-group-item` | glass | A button of a GlassButtonGroup: an icon that opens into its word while pointed at or focused from the keyboard (`reveal`), or stays open while the stage is wide enough (`keep`). |
| `glass-card` | glass | A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. |
| `glass-checkbox` | glass | A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round. |
| `glass-config` | glass | What the glass inside it does unless it says otherwise: the look of every GlassStage's lens, whether held glass follows the pointer, and the tempo of GlassSwap's label changes. |
| `glass-dialog` | glass | A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. |
| `glass-dropdown-menu` | glass | A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass. |
| `glass-input` | glass | A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back. |
| `glass-menu` | glass | A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes. |
| `glass-popover` | glass | A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back. |
| `glass-search` | glass | A search field of liquid glass on a GlassStage. |
| `glass-select` | glass | One choice of a GlassSelect. |
| `glass-slide-to-confirm` | glass | Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done. |
| `glass-slider` | glass | A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves. |
| `glass-stage` | glass | A stage for liquid glass: its content is what the glass lies over, and the glass components inside it draw on one canvas over a picture of it in WebGL2. The glass bends, magnifies and frosts it. |
| `glass-swap` | glass | A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. |
| `glass-sweep` | glass | A glass button that turns its GlassStage behind a wave of colour. |
| `glass-switch` | glass | A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands. |
| `glass-tabs` | glass | A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands. |
| `glass-toast` | glass | One piece of news: a title, a line under it, and an action that dismisses it. |
| `hover-card` | controls | A card of details that shows when the pointer rests on an element (a link, most often) or when it takes the keyboard focus. |
| `kbd-key` | controls | A key of the keyboard, as in a shortcut: <KbdKey>Ctrl</KbdKey> + <KbdKey>K</KbdKey>. |
| `list` | controls | A list of items to pick from: one, or several with `multiple`. |
| `menu-select` | core | A dropdown list of choices, in one list or in groups set apart by a line. |
| `number-field` | controls | A labelled number field with − and + buttons, written in the format of the language (or `formatOptions`, e.g. a percentage). |
| `pagination` | controls | Buttons to move through the pages of a long list: previous, the first and last pages, the pages around the current one, next. Arrow keys, Home and End move between the buttons. |
| `pin-input` | controls | A one-time code typed into a row of boxes, one character each; the caret moves on by itself, a pasted code fills every box, and `oncomplete` hears the code once every box is filled. |
| `popover` | controls | A floating panel opened by a click on its trigger, for a short form or some details. |
| `progress-bar` | controls | A bar that fills as a task goes on; while the amount is not known (`null`), a stripe slides along it instead. |
| `radio-group` | controls | A list of radio buttons, each with its label and an optional line of description under it. Arrow keys move between the choices and pick them. |
| `rating-control` | controls | A rating out of a few stars. |
| `scroll-area` | controls | A box whose content scrolls past a height, with thin scrollbars drawn in the theme instead of the system's. With a `label`, the keyboard can reach it and scroll it with the arrow keys. |
| `segmented-control` | controls | A row of exclusive choices in a tray, the one chosen raised in it (Grid, List, Columns). Arrow keys move between the choices and pick them. |
| `separator` | controls | A thin line that sets groups apart, across or upright; across, it can carry a word in its middle. Screen readers skip it. |
| `settings-card` | core | A card of the Settings page: an icon, a title, actions on the right and, under them, rows of settings. |
| `sheet` | controls | A panel that slides in from an edge of the window, with a title, a close button, a body and an optional footer. |
| `skeleton-block` | controls | A pulsing grey block that holds the place of content while it loads (a line of text, a picture); hidden from screen readers. |
| `slider-control` | core | A slider over a range of numbers; the part before the thumb takes the accent colour. |
| `spinner` | controls | A turning circle that says something is under way; a screen reader announces its label ("Loading" by default). |
| `stepper` | controls | The steps of a task in order, the one in progress marked and the ones done ticked. |
| `switch-control` | core | An on/off switch. `label` names it for screen readers; show a visible label next to it. |
| `tabs` | controls | Tabs: a row of tabs and the panel of the one open. Arrow keys move between tabs; `panel(value)` draws a tab's panel. |
| `tags-input` | controls | A labelled field of words (tags). |
| `text-area` | controls | A labelled text field over several lines, stretched by its corner, with a hint or an error under it and, given `maxlength`, a count of the characters typed. |
| `text-field` | controls | A labelled one-line text field, with an optional icon before the text, a hint and an error under it. |
| `toast-host` | core | Draws the toasts pushed with `notify()` (lib/toasts.svelte.ts), in the bottom right corner. |
| `toggle-button` | controls | A button that stays pressed or not, like Bold in a text toolbar. `label` names it when it holds an icon alone; Space or Enter presses it. |
| `tooltip` | core | A short label that shows on hover or keyboard focus. The element it describes is written by the caller, with the props it is handed: `{#snippet trigger(props)}<button {...props}>…</button>{/snippet}`. |

### vue

| Component | Module | What it is |
| --- | --- | --- |
| `accordion` | controls | A list of headings that each fold open onto their content, one at a time or several at once (with `multiple`). The content of each entry goes in the slot named after its value. |
| `agent-activity` | agents | What an agent did on the way to its answer, as one quiet log: thoughts, searches, files read, tools called, edits. |
| `alert` | controls | A message set in the page: an icon, a title, a line of text and actions, in four tones (information, success, warning, danger). A warning or an error interrupts a screen reader. |
| `answer-context` | agents | Keep the cited passages even when a file is removed from the next message. |
| `attachment-list` | agents | The files joined to a message: as tiles with a preview, as chips in a line, or as rows with their details. |
| `avatar` | controls | A person or an agent as a small picture: the image, or the initials on a quiet fill while it loads and where there is none, and a user icon without a name. |
| `badge` | controls | A small label for a status or a count, in six tones: neutral, accent, outline, success, warning, danger. After the catalogue of SIGMA-UI (MIT). |
| `breadcrumb` | controls | Where the page sits in the site: the path from the root as links separated by arrows, the last one being the page on screen. With `max`, the middle levels fold into a menu behind an ellipsis. |
| `button` | controls | A button in four looks (primary, outline, ghost, danger) and three sizes, the last for an icon alone. It can be a submit or a reset button. |
| `calendar` | controls | A month of days to pick one from, or a range with two picks. The names, the first day of the week and the heading follow the language. |
| `camera-presets` | generate | Camera moves for a generation, in tiles that play the move under the pointer or the focus, with an intensity. The moves come from shared/generation.ts; when the model takes none, the tiles are greyed. |
| `card` | controls | A framed group on the theme's surface: a title, with an icon and a line under it if wished, then the content, and the actions at its foot (slot `actions`). |
| `chat-message` | agents | A turn of a conversation: who it is from sets its side, a bubble or plain text holds what was said, with an avatar, a name and time, and a footer around it. |
| `checkbox-control` | controls | A checkbox with its label: a box that shows a check once ticked, a dash when mixed (some of what it stands for is ticked), and a label that ticks it too. A mixed box becomes ticked when clicked. |
| `checkpoint-mark` | agents | A point of the conversation that can be gone back to: a bookmark, its label and a quiet detail, a line across, and a button that restores the work as it stood there (with `restorable`). |
| `citation-marker` | agents | A small numbered mark in a text, tied to one source of the list: a hover opens a preview of its site, title and excerpt, and a press leads to its address. Without a source, it is a plain number. |
| `code-block` | agents | Code to read and to copy: a header with the file's name or the language and a copy button, line numbers, lines picked out, long lines that scroll or wrap, and a small built-in colorizer. |
| `collapsible` | controls | A block that folds: a trigger line with a title and a turning arrow, and a panel that opens and shuts. After the catalogue of SIGMA-UI (MIT). |
| `color-picker` | controls | A colour chosen from a swatch button that opens a card: an area for saturation and brightness, sliders for the hue and (with `alpha`) the opacity, a field for hex or `rgb()`, and named presets. |
| `combo-box` | controls | A field that picks one option from a list: a labelled box where typing filters the choices, a button that shows them all, and a line when nothing matches. After the catalogue of SIGMA-UI (MIT). |
| `command-palette` | controls | A command palette in a dialog: a search box over commands in groups, each with an icon and its shortcut keys. |
| `confirm-dialog` | controls | A dialog that asks before an action that cannot be undone: a title, a line, any content, and a cancel and a confirm button, the confirm in red with `danger`. |
| `context-menu` | controls | A menu opened by a right click or a long press on an area: entries with icons, separators, a red tone for those that destroy, entries that can be disabled or checked, and their shortcut keys. |
| `context-meter` | agents | How full the model's context is: a small ring and a percentage, which open onto what fills it, part by part, and a button to compact it (with `compactable`). The ring warns as the limit nears. |
| `data-table` | controls | A table of rows and columns: a header row, columns aligned to the start, centre or end, an optional caption, and a line saying so when there are no rows. Any cell can show more than text. |
| `date-picker` | controls | A button that shows a date, or a range of dates, and opens a calendar to pick it. |
| `dialog` | core | A dialog over the page: a title with a close button, an optional line under it, the content and an optional footer for the buttons. Its width can be set. |
| `drop-zone` | controls | An area to drop files on, which also opens the file picker with a click, Enter or Space. |
| `dropdown-menu` | controls | A menu that opens from the button it wraps: entries with an icon if wished, in red, set apart by a separator, greyed out or checked, and their shortcut keys. Picking one reports its id. |
| `edit-approval` | agents | Review one proposed edit, decide once, then show only the matching tool result. |
| `empty-state` | controls | What a list, a search or a page says while it has nothing to show: an icon, a title, a line and what to do next. After the catalogue of SIGMA-UI (MIT). |
| `file-diff` | agents | A change to a file: its path, how many lines came and went, and the lines themselves with their old and new numbers, added ones on a green ground and removed ones on a red one. |
| `file-tree` | agents | The files a run touched, as a folder tree: folders open and shut, each file shows the lines it gained and lost, and a folder sums up its files. |
| `generation-composer` | generate | The bar that asks for a generation: the prompt, the mode, the model, the parameters and the Generate button with the cost before sending. |
| `generation-params` | generate | The parameters of a generation in compact chips: aspect ratio, resolution, duration, number of outputs, seed and frame rate. |
| `generation-queue` | generate | The generation jobs in progress and done, shown the same for every provider. |
| `glass-accordion` | glass | An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room. |
| `glass-accordion-tiles` | glass | An accordion of liquid glass tiles on a GlassStage: a block of tiles that part. |
| `glass-action-button` | glass | A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done. |
| `glass-badge` | glass | A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass. |
| `glass-button` | glass | A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held pointer a little and swings back. |
| `glass-button-group` | glass | A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused. |
| `glass-button-group-body` | glass | One body of glass in a GlassButtonGroup: the items inside it swell, follow and light as one piece. Inverse glass takes the text colour, surface glass the card's, clear glass the stage's tint. |
| `glass-button-group-item` | glass | A button of a GlassButtonGroup: an icon that opens into its word while pointed at or focused from the keyboard (`reveal`), or stays open while the stage is wide enough (`keep`). |
| `glass-card` | glass | A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. |
| `glass-checkbox` | glass | A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round. |
| `glass-config` | glass | What the glass inside it does unless it says otherwise: the look of every GlassStage's lens, whether held glass follows the pointer, and the tempo of GlassSwap's label changes. |
| `glass-dialog` | glass | A dialog of liquid glass on a GlassStage: a glass button opens a pane of frosted glass over the stage. |
| `glass-dropdown-menu` | glass | A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass. |
| `glass-input` | glass | A text field of liquid glass on a GlassStage. Type and its clear button pinches off its end as a droplet; clear it and the droplet melts back. |
| `glass-menu` | glass | A menu of liquid glass on a GlassStage: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes. |
| `glass-popover` | glass | A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the popover, then folds back. |
| `glass-search` | glass | A search field of liquid glass on a GlassStage. |
| `glass-select` | glass | A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards. |
| `glass-slide-to-confirm` | glass | Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done. |
| `glass-slider` | glass | A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves. |
| `glass-stage` | glass | A stage for liquid glass: its content is what the glass lies over, and the glass components inside it draw on one canvas over a picture of it in WebGL2. The glass bends, magnifies and frosts it. |
| `glass-swap` | glass | A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. |
| `glass-sweep` | glass | A glass button that turns its GlassStage behind a wave of colour. |
| `glass-switch` | glass | A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands. |
| `glass-tabs` | glass | A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands. |
| `glass-toast` | glass | Toasts of liquid glass on a GlassStage: news that arrives on the stage. |
| `hover-card` | controls | A card of richer content that opens beside an element, most often a link, when the pointer rests on it or the focus comes, after a short delay (`openDelay`), on the side chosen. |
| `kanban-board` | controls | A board of columns whose cards the user moves, within a column and from one to another, by dragging a handle or from the keyboard. |
| `kbd-key` | controls | A key of the keyboard, drawn as a small keycap, for a command's row or a line of text. After the catalogue of SIGMA-UI (MIT). |
| `list` | controls | A list of items to pick from, one at a time or several (with `multiple`): each item has a label, and an icon and a line under it if wished, and the selection is drawn in the accent colour. |
| `media-shortcuts` | media | The keyboard shortcuts of a player, and the sheet that lists them. |
| `media-timeline` | media | A multitrack timeline: tracks with mute, solo and lock, and clips to drag, trim, split, copy and paste, with snapping, zoom and scrolling at the edges. |
| `menu-select` | core | A button that shows the current choice and opens a short list to pick another, in one list or in groups. |
| `message-actions` | agents | What can be done with an answer, in a quiet row under it: copy, ask again, and say whether it helped with a thumb up or down. Each shows only when it is wanted, and more buttons can be added. |
| `message-branches` | agents | A reply that was asked again has several versions: two arrows step through them, around the place of the one in view ("2 / 3"). Nothing is drawn while there is a single version. |
| `message-queue` | agents | The messages typed while a reply was still being written, waiting in the order they will be sent: each can be sent at once, taken back into the input or dropped. |
| `message-scroller` | agents | The transcript's box: it stays at the latest turn while an answer streams, lets go as soon as the reader scrolls up, and offers a button back to the end. After the Message Scroller of beUI (MIT). |
| `mini-calendar` | controls | A strip of a few days to pick one from, a week by default, under the name of their month, with arrows that move on by as many days. |
| `model-picker` | generate | The generation models of a catalogue, with what each one makes and its price: the modes, the longest output, the highest resolution. |
| `model-selector` | agents | Two controls side by side: a model picker, in a list that a field filters and groups by provider, and a picker for how hard the model thinks (only with `efforts`). |
| `notification-center` | controls | A bell that counts the unread notifications and opens their list beside it. |
| `notification-list` | controls | The notifications received, grouped by day with the newest first: each with its icon, its time, its text and its actions. |
| `number-field` | controls | A number field with its label: minus and plus buttons around the figure, bounds and a step, a number format (percent, currency…) and a hint under it. After the catalogue of SIGMA-UI (MIT). |
| `pagination` | controls | Page buttons for a long list: previous and next, the first and last page, the numbers around the current one, and dots for the gaps. After the catalogue of SIGMA-UI (MIT). |
| `pin-input` | controls | A code typed one character per cell: six cells by default, digits only by default, the focus moving on as each is filled. With `mask`, what is typed is hidden. It tells when every cell is filled. |
| `popover` | controls | A small panel that opens beside the element pressed, on any side and aligned to its start, centre or end. It closes on a press outside, on Escape, or from its own content. |
| `progress-bar` | controls | How far something is: a bar that fills from side to side, or runs on without end while the amount is unknown (`modelValue` null). After the catalogue of SIGMA-UI (MIT). |
| `prompt-input` | agents | Where a prompt is written: a field that grows with its text, a menu to add something (with `actions`), and a send button that becomes a stop button while an answer is on its way. |
| `provider-icon` | agents, usage | The mark of a model provider or of a coding tool: OpenAI, Claude, Gemini, Cursor… beside a model's name, a usage bar or a menu entry. |
| `question-card` | agents | The agent stops to ask: a question, answers to pick from (several with `multiple`), room for an answer of one's own (with `allowOther`) and a button to skip (with `skippable`). |
| `quota-banner` | usage | What is left of an allowance: the count, a bar, when it comes back and a button to get more (with `action`). The count and the bar turn amber near the limit and red once nothing is left. |
| `radio-group` | controls | A set of radio buttons to choose one option: each has a label and an optional line under it, laid out in a column or in a row. After the catalogue of SIGMA-UI (MIT). |
| `rating-control` | controls | A row of stars to rate with, five by default, by pointer or keyboard. Choosing the current rating again clears it (with `clearable`). After the catalogue of SIGMA-UI (MIT). |
| `reasoning-block` | agents | The model's reasoning, folded under one line that shimmers while it streams and then says how long it took. |
| `reference-slots` | generate | The references of a generation in named slots: the start and end frames, or a character, a style and a subject, as the mode proposes. |
| `reply-session` | agents | A simulated continuation from a saved tool result, with one queue for both replies. |
| `resizable-panels` | controls | A group of panels that handles resize, side by side or stacked: each panel is sized in pixels or shares the room left, between a least and a most size, and some fold away. |
| `response-stream` | agents | An answer as it arrives: the text so far, the newest words fading in and a caret at the end while it streams. It is marked busy to a screen reader until it is complete. |
| `rich-text-editor` | editor | A rich text editor on Tiptap (MIT), which takes and gives Markdown. |
| `run-activity` | agents | One activity log per run. Use the conversation, branch and run IDs as the key. Calls keep their own IDs, even when two tasks use the same tool at once. |
| `scroll-area` | controls | A region that scrolls under thin bars of the theme, shown on hover, while scrolling or always. It scrolls past a set height, and with a label the keyboard can reach it. |
| `segmented-control` | controls | A strip of side-by-side choices where exactly one is on, to switch a view or a mode in place; unlike tabs, it holds no panels. |
| `separator` | controls | A thin line between two parts, horizontal or vertical; a horizontal one can carry a word in the middle. After the catalogue of SIGMA-UI (MIT). |
| `settings-card` | core | A card for a setting: an icon and a title, actions at the right, and under them the content, set in a nested panel. |
| `sheet` | controls | A panel that slides over the page from the right, the left, the top or the bottom: a title, a close button, a line of description, the content and a footer. It shuts on Escape or a click outside. |
| `skeleton-block` | controls | A grey shape where content will stand, pulsing while it loads: a block of any width, height and corner radius. After the catalogue of SIGMA-UI (MIT). |
| `slider-control` | core | A slider to pick a number between two bounds, by steps: a track filled up to the thumb. |
| `sortable-list` | controls | A list whose items the user puts in order, by dragging a handle or from the keyboard: Space lifts an item, the arrows move it, Space drops it and Escape puts it back where it was. |
| `source-list` | agents | The sources an answer leans on, folded under one line that gives their count: each is a numbered link with its title and the site's name. After the Citations of beUI (MIT). |
| `spinner` | controls | A small spinning ring that says something is loading, with a label for a screen reader and a size of your choice. After the catalogue of SIGMA-UI (MIT). |
| `stack-trace` | agents | A failure and where it happened: the kind of error and its message, then the calls that led to it, read from a raw trace and folded under a count. |
| `stepper` | controls | The steps of a task in order: numbered markers joined by lines, each with a title and a line of detail, and a check on the steps done. |
| `style-presets` | generate | Styles for a generation, in chips that each carry a weight and can be reordered by the keyboard or the pointer, added from a menu or removed. |
| `suggestion-chips` | agents | What to ask next, as a row of chips: a press on one hands its text back to be sent. After the AI components of affectUI and beUI (MIT). |
| `switch-control` | core | A switch for a setting that applies at once: a track and a thumb that slides. Disabled, it fades and takes no click. |
| `tabs` | controls | Tabs over panels: a row of labelled tabs, each with an icon if wished or greyed out, and the panel of the chosen one below. Drawn as a line under the tab or as a pill behind it. |
| `tags-input` | controls | A field that turns what is typed into tags: Enter or a comma adds one, leaving the field or pasting does too, and each tag has a button to remove it. |
| `terminal-block` | agents | A command the agent runs and what it prints: the output keeps its colours, the view follows it while the reader stays at the bottom, and the heading ends on the exit code. |
| `test-results` | agents | A test run by the agent: how many tests passed, failed, were skipped or are running, a bar in the same shares, then each suite, which folds open to its tests. |
| `text-area` | controls | A labelled field for several lines of text, with a hint or an error message under it and, with a limit, a count of the characters typed out of it. |
| `text-field` | controls | A labelled field for one line of text: text, search, email, password or url, with a hint or an error message under it and room before the text for an icon or a button. |
| `thinking-loader` | agents | "The model is working", in one line: a dot and a label under a sweeping light, which walks through phases (Thinking, Searching, …) and settles on a check and the time it took. A pill or plain text. |
| `toast-host` | core | The short notices that appear over the page to say something happened: information, success, a warning or an error, each with an icon, an optional action and a close button. |
| `todo-list` | agents | An agent's plan as a list of tasks: waiting, under way, done or dropped. The header counts the tasks done and fills a bar, and the list folds once they all are (with `collapseOnComplete`). |
| `toggle-button` | controls | A button that stays pressed: it holds a label or an icon, and its look shows whether it is on or off. After the catalogue of SIGMA-UI (MIT). |
| `tool-approval` | agents | An agent asks before it acts: what it wants to do, how risky it is, the tool's arguments under a fold, and the answers once, always and no. |
| `tool-call` | agents | A tool call in one line: the tool's name, what it does, how it went and how long it took. The line folds open to the arguments and the result, with a copy button, and to the error with a retry. |
| `tooltip` | core | A short hint beside what the pointer or the focus is on, on any of the four sides. |
| `transport-bar` | media | The bar that drives a player, video or sound. |
| `upload-list` | controls | The list of files being uploaded, each with its size, where it stands and its actions. |
| `usage-bar` | usage | How much of an allowance is spent: a bar whose spent part is solid and whose remainder is hatched, with a mark for the expected pace and a tag for the time left before the allowance comes back. |
| `usage-card` | usage | One allowance as a card: its name, the share spent, a trend arrow, and a usage bar under them, with a mark for the expected pace and the time left before it comes back. |
| `usage-group` | usage | A named group of usage bars: a heading with a coloured dot, a mark and a control at the end, over the bars themselves, which take the group's colour (`color`). |

### avalonia

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | gallery | A message inside the page: info, success, warning or error, each with its icon and tint, holding a title, a text and optional action buttons. |
| `badge` | core | A small pill for a label or a count: a Border with class badge, neutral, or accent, success, warning or danger. |
| `button` | core | Avalonia's Button, dressed by the theme: primary (accent), secondary, quiet (ghost) and danger looks, disabled, an icon with text or an icon alone with an accessible name; Enter and Space press it. |
| `card` | core | A framed group: a Border with class card, on the theme's surface with its soft shadow and corners, holding a title, content and optional actions. |
| `checkbox` | core | Avalonia's CheckBox for a yes or no applied later: on, off and mixed (an "all" box over its items), its label part of the box so a click on it toggles too; Space toggles it. |
| `collapsible` | core | Avalonia's Expander, dressed by the theme: a click, Enter or Space opens and closes it, and its automation peer tells whether it is open. |
| `confirm-dialog` | gallery | A modal dialog that asks before a destructive action: the focus starts on Cancel, the confirm button is in the danger colour, Escape cancels. |
| `dialog` | gallery | AppDialog, a modal window with a heading, a body and two actions: the focus stays inside, Escape closes it and AppDialog.Show gives the focus back to what opened it. |
| `dropdown-menu` | core | A MenuFlyout opened from a Button, with icons, separators, a checked item, a disabled item and the items' shortcuts; the arrows move, Enter chooses, Escape closes it and gives the focus back. |
| `empty-state` | gallery | What a page or a list shows while it has nothing yet: an icon in a soft disc, a title, a text and optional actions, centred. |
| `list` | core | Avalonia's ListBox (class soft): one or several items selected in the accent, the arrows, Home, End and the first letters move, Enter or a double click opens the item, a right click opens its menu. |
| `progress-bar` | core | Avalonia's ProgressBar (class soft), a thin rounded bar with its value shown beside its label, or indeterminate when the total is unknown. |
| `radio-group` | gallery | RadioButtons in a panel with RadioGroup.IsEnabled: one tab stop, the checked button's, and the arrows move and choose, wrapping at the ends; Avalonia leaves that keyboard out. |
| `select` | core | Avalonia's ComboBox, dressed by the theme: Enter, Space or Alt+Down open it, the arrows and the first letters move, Escape closes it without changing the value. |
| `separator` | core | Avalonia's Separator as a hairline in the quiet border colour, across by default and down with class vertical. |
| `slider` | core | Avalonia's Slider with a step (TickFrequency, IsSnapToTickEnabled) and its value shown beside its label; the arrows, Page Up and Page Down, Home and End move it. |
| `spinner` | gallery | A turning accent arc for a task of unknown length: IsActive starts and stops it, Label names it for assistive technology, and it only breathes in place when animations are reduced. |
| `switch` | core | Avalonia's ToggleSwitch for a setting applied at once: its header is its content, so a click on it toggles too and names it, On and Off are in words (translated); Space toggles it. |
| `table` | gallery | Avalonia's TableView (read-only, Avalonia 12.1): the header stays in sight while the rows scroll, a click or Space on a header sorts by its column through TableSort, Tab goes through the headers and then to the rows as one stop (TableKeyboard), and the mouse and the arrows select a row. |
| `tabs` | core | Avalonia's TabControl with body-sized headers and an accent pill under the chosen tab; the tab row is one tab stop and the arrows move between tabs. |
| `text-field` | core | A TextBox under a Label whose click focuses it, with a placeholder, a hint, an error from INotifyDataErrorInfo shown under the field in the danger colour, and a disabled state. |
| `textarea` | core | A TextBox on several lines (AcceptsReturn) that grows with its text up to MaxHeight and then scrolls, with the same label, hint and error as the text field. |
| `toast` | gallery | Toast.Show puts a notification in the window's corner through Avalonia's WindowNotificationManager: info, success, warning or error, an optional action, gone after a few seconds unless hovered, never focused, a live region. |
| `tooltip` | gallery | Avalonia's ToolTip.Tip, which shows on hover after ToolTip.ShowDelay; FocusToolTip.IsEnabled also shows it on keyboard focus and lets Escape hide it. |

### dioxus

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | core | A banner inside the page, distinct from the toasts, in info, success, warning and error looks, each with its icon: a title, a text and an optional action; errors and warnings are announced at once (role alert). |
| `badge` | core | A small label or count in neutral, accent, success, warning and danger looks. |
| `button` | core | A <button> in four kinds (standard, accent for the main action, subtle, danger), disabled, with an icon and its text (Button) or an icon alone named for assistive technology (IconButton); Enter and Space press it. |
| `card` | core | SettingCard (an icon, a title, a description, actions on the right and content under them) and Panel (a free framed group), in the theme's surface colour. |
| `checkbox` | core | A native checkbox drawn in the theme: on, off or mixed (a box that stands for others, some ticked); Space or a click on its label toggles it; disabled. |
| `collapsible` | core | A header button that shows or hides the region under it: a click, Enter or Space opens or closes it, and aria-expanded tells whether it is open. |
| `confirm-dialog` | core | The dialog asking before an action: the focus starts on the safe answer (Cancel), Escape cancels, and `danger` puts the destructive answer in the danger colour. |
| `dialog` | core | A modal window over the app with a title, content and two actions: it takes the focus, keeps Tab inside, closes with Escape or a click on the veil, and gives the focus back to what opened it. |
| `dropdown-menu` | core | A menu opened from a button (ARIA menu button): actions, separators, ticked items, disabled items and their shortcuts (aria-keyshortcuts); the arrows go round it, Home, End and the first letters move too, Enter or Space chooses, Escape or Tab closes it and gives the focus back. |
| `empty-state` | core | What a page shows when it has nothing yet: an icon, a title, a text and an optional action. |
| `glass-accordion` | glass | An accordion of liquid glass: glass pills that each grow into a card, width and height together, while the others make room. |
| `glass-accordion-tiles` | glass | An accordion of liquid glass tiles: a block of tiles that part to open one. |
| `glass-action-button` | glass | A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done. |
| `glass-badge` | glass | A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass. |
| `glass-button` | glass | A button of liquid glass: it swells under the pointer, grows when pressed, follows a held pointer a little and swings back; two glass buttons pulled together melt into one body. |
| `glass-button-group` | glass | A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused; the arrows move between the items. |
| `glass-card` | glass | A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. |
| `glass-checkbox` | glass | A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in; Space toggles it, square or round. |
| `glass-dialog` | glass | A dialog of liquid glass: a glass button opens a pane of frosted glass over the stage; it closes with Escape or a press outside. |
| `glass-dropdown-menu` | glass | A dropdown menu of liquid glass: the menu grows over its button from the button's own glass; its items (GlassMenuItem) are actions with icons, dangerous or disabled. |
| `glass-input` | glass | A text field of liquid glass: as you type, its clear button pinches off its end as a droplet; clear it and the droplet melts back; what is wrong shows under it. |
| `glass-menu` | glass | A menu of liquid glass: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes; an item can open a submenu. |
| `glass-popover` | glass | A popover of liquid glass: its button lets go of its label and its glass grows up into the popover, then folds back. |
| `glass-search` | glass | A search field of liquid glass that finds in the layers it is given: its layers bud off as droplets and the results open under it. |
| `glass-select` | glass | A select of liquid glass: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards. |
| `glass-slide-to-confirm` | glass | Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done. |
| `glass-slider` | glass | A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves. |
| `glass-stage` | glass | A stage for liquid glass: its children are what the glass lies over, and the glass components inside it draw on one canvas over a picture of them in WebGL2, which the glass bends, magnifies and frosts; GlassConfig gives the stages inside it their lens, pull and label tempo; without WebGL2 every component falls back on CSS. |
| `glass-swap` | glass | A label that changes letter by letter: text comes in letter by letter, an icon rises in as one piece, each out of a blur. |
| `glass-sweep` | glass | A glass button that turns its stage behind a wave of colour (use_glass_sweep). |
| `glass-switch` | glass | A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands; Space, a drag or a click on its label turns it. |
| `glass-tabs` | glass | A segmented control whose selection travels as a glass lens: a flat highlight under the chosen option at rest, it clears while it travels or is held and frosts back over where it lands. |
| `glass-toast` | glass | Toasts of liquid glass: news that arrives on the stage (use_glass_toasts), stacked, opened into a list and cleared. |
| `list` | core | A listbox to choose one item: the arrows, Home, End and the first letters move the choice, Enter or a double click opens the item; the chosen one is shown in the accent colour and announced through aria-activedescendant. |
| `progress-bar` | core | A progressbar with its label and value ("40 %"), or a running stripe while the total is unknown; under reduced motion the stripe stands still. |
| `radio-group` | core | Choice (segments) and Swatches (colours): native radio buttons of one group in a radiogroup, one tab stop, the arrows move the choice. |
| `select` | core | A drop-down list (ARIA select-only combobox) under its label: Enter, Space, Alt+Down or the arrows open it; the arrows, Home, End, Page Up, Page Down and the first letters move in it; Enter or Space chooses; Escape closes it without changing the value; a click outside closes it. |
| `separator` | core | A line between groups, horizontal or vertical (role separator with its orientation). |
| `slider` | core | A native range input with a step, its value shown beside it and given as aria-valuetext; the arrows, Page Up, Page Down, Home and End move it. |
| `spinner` | core | A turning ring with its label, shown or only read aloud (role status); the caller removes it when the task ends; it turns slower where the system asks for less motion. |
| `switch` | core | A native checkbox with the switch role, read as on or off: Space or a click on its label turns it at once; disabled. |
| `table` | core | Rows under a header that stays in sight while they scroll; a header button sorts its column (as text or as numbers) and again turns the order round; a click or the arrows, Home, End, Page Up and Page Down choose a row, Enter or a double click opens it. |
| `tabs` | core | The ARIA tabs pattern: the open tab is marked, the arrows, Home and End open the next tab and move the focus to it, one tab stop for the row, then the panel. |
| `text-field` | core | An <input> under its label (a click on the label focuses it), with a placeholder, a hint under the field, what is wrong in the danger colour when invalid, and a disabled state; Enter can keep its text. |
| `textarea` | core | A <textarea> under its label that grows with its text from `rows` to `max_rows` lines, then scrolls, with the same placeholder, hint, error and disabled state as the text field. |
| `toast` | core | Notifications at the bottom right in info, success, warning and error looks, with an optional action (notify_with_action): each goes away after five seconds, stays while the pointer rests on it, never takes the focus and is announced (role status). |
| `tooltip` | core | A short text above a control, shown after a short delay on hover and on keyboard focus, hidden with Escape; the control is described by it (aria-describedby). |

### egui

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | core | A message inside the page: widgets::alert, with information, success, warning and error tones, each with its icon, and a title, a text and an optional action; widgets::note, a short line in a tone. |
| `badge` | core | A small label or count: widgets::badge, with neutral, accent, success, warning and danger tones, readable on its own tint. |
| `button` | core | A button that runs an action: egui's Button in the theme for the secondary look, and from src/widgets/button.rs the accent (primary), quiet and danger looks, an icon with its text and an icon alone with its accessible name and tooltip; disabled with add_enabled; Enter and Space press it. |
| `card` | core | A framed group in the theme's surface colour: widgets::card, holding a title (widgets::caption), content and actions; widgets::setting and setting_wide lay a setting out on a card. |
| `checkbox` | core | A yes or no applied later: egui's Checkbox, on, off and mixed (indeterminate, for a box over others); its label toggles it too, and Space. egui's own widget in the base's theme: it brings no file. |
| `collapsible` | core | A header that shows or hides what is under it: egui's CollapsingHeader, opened and closed with a click, Enter or Space, and read by assistive technology as expanded or collapsed. egui's own widget in the base's theme: it brings no file. |
| `confirm-dialog` | core | A dialog that asks before an action: widgets::confirm. The focus starts on Cancel, the action is in the danger colour, and Escape cancels. |
| `dialog` | core | A window over the app with a title, content and actions: widgets::dialog on egui's Modal. Tab stays inside while it is open, Escape and a click beside it close it, and the focus goes back to what opened it. |
| `dropdown-menu` | core | A menu opened from a button: egui's menu_button through widgets::dropdown_menu, with items and their shortcuts, separators, a checked item and a disabled one; the arrows move, Enter chooses, Escape closes it and gives the focus back to the button. |
| `empty-state` | core | What a page shows when it has nothing yet: widgets::empty_state, with an icon, a title, a text and an optional action. |
| `list` | core | A list of rows, one selected in the accent: widgets::list, a list box that scrolls, one stop of Tab, whose selection follows the arrow keys, Home, End and the first letters typed, and whose row opens with Enter or a double click. |
| `progress-bar` | core | How far a task has gone: egui's ProgressBar for a known total, and widgets::busy_bar for a task whose end is unknown (still where the system asks for less motion). |
| `radio-group` | core | One choice among a few, all in sight: widgets::radio buttons in a widgets::Choices group, one stop of Tab, where the choice follows the arrow keys, Home and End; widgets::swatch, a colour picked as a radio button. |
| `select` | core | One choice from a drop-down list: widgets::select, egui's ComboBox, which opens with a click, Enter, Space or Alt+Down, moves with the arrows and by the first letters typed, and closes with Escape without changing the value. |
| `separator` | core | A line between groups: egui's separator, horizontal in a column and vertical in a row, in the theme's border colour. egui's own widget in the base's theme: it brings no file. |
| `slider` | core | A value within a range: widgets::slider, egui's Slider with a step, moved with the mouse, the arrow keys, Page Up and Page Down, Home and End; the gallery shows its value under it. |
| `spinner` | core | Something is going on: egui's Spinner through widgets::spinner, which gives it a label for assistive technology and draws it still where the system asks for less motion; shown only while the task runs. |
| `switch` | core | An on or off applied at once: widgets::switch, read by assistive technology as a switch that is on or off; a click on it or its label, Space or Enter flips it. |
| `table` | core | Rows and columns under a header that stays in sight while the rows scroll: widgets::table on egui_extras' TableBuilder. A column's name sorts the rows by it, then the other way; a row is selected with a click, and with the arrows, Home and End once the rows have the focus. |
| `tabs` | core | Switches between panels of one page: widgets::tabs, a tab list that is one stop of Tab, whose selected tab is marked and followed by the arrow keys, Home and End. |
| `text-field` | core | One line of text: egui's TextEdit::singleline inside widgets::field, which puts the label over it (a click on the label focuses the field), a placeholder, a hint or an error message under it (read as its description, the error marking it invalid), and a disabled state. |
| `textarea` | core | Several lines of text: egui's TextEdit::multiline in a ScrollArea that grows with the text up to a height and then scrolls, inside widgets::field for the same label, hint and error as the text field. It brings no file of its own: the text field's. |
| `toast` | core | A notification that goes away by itself: widgets::Toasts, at the bottom right of the window, in four tones with an optional action. It stays while hovered, never takes the focus, and is announced to assistive technology. |
| `tooltip` | core | A short text about a control: egui's tooltip through widgets::tooltip, which shows it on hover and on keyboard focus after a short delay, hides it with Escape, and gives it to assistive technology as the control's description. |

### gpui

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | core | A message inside the page, on a strip tinted with its kind's colour: info, success, warning and error, each with its icon, an optional title and an optional action. |
| `badge` | core | A small label or count: neutral, accent, success, warning and danger looks. |
| `button` | core | Runs an action: accent, standard, subtle (ghost) and danger looks, a disabled state, an icon with its text or alone (named by its tooltip). Tab reaches it, Enter and Space press it. |
| `card` | core | A framed group on the surface colour: a setting row (icon, title, text and its control) or a panel with a title, its content and its actions. |
| `checkbox` | core | A yes or no applied later: on, off and mixed. The whole row, label included, toggles it; Space flips it. |
| `collapsible` | core | A card whose header shows or hides the rows under it: a press, Enter or Space opens and closes it, and assistive technology hears whether it is open. |
| `confirm-dialog` | core | A dialog that asks before an action: the safe answer first, the one that cannot be undone in the danger colour. Escape answers cancel. |
| `dialog` | core | A window over the app with a title, a text and its actions, over a scrim that takes every press. It takes the focus on its first button, Tab and Shift+Tab go round its buttons without leaving it (gpui-base's focus trap), Escape or a press outside closes it, and the focus goes back to what opened it. |
| `dropdown-menu` | core | A menu opened from a button: items with an icon, a tick or their keys, separators, items that cannot be chosen. The arrows move in it, Enter chooses, Escape closes it; the focus stays on the button. |
| `empty-state` | core | What a page shows while it has nothing yet: an icon, a title, a text and an optional action. gpui-component's Empty, dressed in the palette. |
| `list` | core | A list of rows, one or several selected in the accent: the arrows, Page Up and Page Down, Home, End and the first letters move in it, Ctrl and Shift add to the selection, Enter or a double press opens a row. |
| `progress-bar` | core | How far a task has gone, filled with the accent; when the total is unknown, a stretch runs along the track (still where the animations are off). |
| `radio-group` | core | One choice among a few, all in sight: one stop for Tab, the arrows move the choice, a press picks one. |
| `select` | core | One choice from a drop-down list that stays inside the window: Enter, Space or Alt+Down open it, the arrows and the first letters move in it, Enter chooses, Escape closes it and keeps the value. |
| `separator` | core | A line between groups, across or upright. gpui-component's Separator, in the palette's divider colour. |
| `slider` | core | A value within a range, by steps of one, its value beside it: a press, a drag, the arrows, Page Up and Page Down, Home and End move it. |
| `spinner` | core | Something going on for a time nobody knows: gpui-component's Spinner beside its label, which assistive technology reads; still where the animations are off. |
| `switch` | core | An on or off applied at once, its state in words beside it and for assistive technology. Space flips it, and its label too when it has one. |
| `table` | core | Rows and columns under a header that stays in sight: a press on a column's header sorts by it, a press or the arrows select a row. gpui-component's DataTable, its rows given by a delegate, dressed in the palette. |
| `tabs` | core | A row of tabs over the panels of one page, the open one marked with the accent: one stop for Tab; the arrows, Home and End move between the tabs. |
| `text-field` | core | One line of text under its label (a press on the label puts the focus in it), with a placeholder, a hint or an error under it, and a disabled state. gpui-component's Input, dressed in the palette. |
| `textarea` | core | Several lines of text that grow with what is typed from two to six lines, then scroll, with the text field's label, hint and error. gpui-component's Textarea, dressed in the palette. |
| `toast` | core | A notification at the bottom right that goes after five seconds, or stays while the pointer is on it: info, success, warning and error looks, an optional action, a close button. It never takes the focus; a live region reads it. |
| `tooltip` | core | A short text about a control, shown after a short delay on hover and when the keys bring the focus to the control; Escape hides it. It names an icon button. gpui-component's Tooltip, dressed in the palette. |

### gpui-ce

| Component | Module | What it is |
| --- | --- | --- |
| `agent-look` | core | What the agent components share: Zeron's palette of hues, an agent's states with their icon, dot and pill, the code's wash and face, key hints and figures (`look::hue`, `look::status_pill`, `look::mono`). |
| `alert` | core | A message inside the page in an info, success, warning or danger tone, each with its icon: a title, a text and an optional action (`alert`). |
| `badge` | core | A small label or count, neutral, accent, success, warning or danger (`badge_of`, `badge`, `chip`). |
| `button` | core | Primary, standard, accent, subtle and danger looks, disabled, with an icon or an icon alone named by its tooltip, one that starts something then stops it; Enter and Space press it (`button`, `button_of`, `run_button`, `icon_button`, `disabled_button`). |
| `card` | core | A framed group on the cards' surface: a title, content and actions (`card_with`), or a setting row (`card`, `panel`). |
| `checkbox` | core | On, off or mixed, its label toggles it too; Space ticks it (`checkbox`, `checkbox_of`). |
| `clipped-text` | core | A line of text that ends with an ellipsis where the room runs out: its whole text then shows on hover, and while the Tab key is on it; one that fits is plain text (`clipped`, and `clipped_inside` for the text of a row or of a button). |
| `collapsible` | core | A card whose header shows or hides what is under it: a click, Enter or Space; read as expanded or not (`expander`, `sub`). |
| `composer` | agents | Where a prompt is written: files with @ and commands or skills with /, in a panel the arrows move in; chips in its footer, and the model and effort picker (`composer::token_at`, `composer::mention_panel`, `composer::model_picker`). |
| `confirm-dialog` | core | A dialog that asks before an action: the focus on the safe answer, the other in the danger colour when it cannot be undone, Escape cancels (`confirm_dialog`). |
| `confirm-option` | core | A confirm dialog with a check box under its text, for what goes with the action, and a line that says what it means; the focus is still on the safe answer first (`confirm_option`, `DialogOption`). |
| `conversation` | agents | A session with an agent: the person's bubble with its mentions, the thinking, the tools it ran and their output, changes to accept or reject, a command to approve, delegated sub-agents, the working line, a reply's actions and an artifact's card (`chat::approval`, `chat::activity`, `chat::changes`). |
| `dialog` | core | A glass card over the dimmed window: the focus stays among its buttons, Escape closes it, the focus goes back where it was (`dialog`, `dialog_with`, `dialog_button`). |
| `dropdown-menu` | core | A menu opened from a button: icons, keys, a ticked item, a disabled one and lines; the arrows move, Enter chooses, Escape closes (`dropdown_menu`, `menu_button`). |
| `empty-state` | core | What a page shows while it has nothing yet: an icon, a title, a text and an optional action (`empty_state`). |
| `explained-button` | core | A button that cannot be pressed and says why in its tooltip, on hover and on the Tab key, which reaches it (`explained_button`). |
| `list` | core | Items with one or several selected, in the accent: the arrows, Home, End and the first letters move, Enter or a double click opens (`list`, `Selection`). |
| `markdown` | agents | A little Markdown drawn on the palette: headings, paragraphs, numbered, bulleted and task lists, quotes, code blocks and rules, with bold and code within a line (`markdown::render`, `markdown::line`). |
| `password-field` | core | One line of text round a GPUI Kit `InputState`, hidden as it is typed, with a button that shows it, then hides it again; for a form field, as the text field (`password_field`). |
| `progress-bar` | core | How far a task has gone, with its value, or a stretch that runs along it while the total is unknown (`progress_bar`). |
| `provider-identity` | agents | The providers and agents an AI interface names, each with its mark and colours of its own: a tile, a chip, a dot, a chart series, worn in the text's ink when colours are off; the models with their prices (`provider::tile`, `provider::chip`, `provider::set_colored`). |
| `radio-details` | core | One choice among a few, each on a line of its own with what it does under it; the keys are those of the radio group (`radio_details`). |
| `radio-group` | core | One choice among a few: one Tab stop for the group, the arrows move the choice (`radio_group`). |
| `select` | core | One value from a glass list: Enter, Space or Alt+Down opens it, the arrows and the first letters move in it, Escape closes it without a change (`dropdown`). |
| `separator` | core | A hairline between groups, across or down (`separator`, `separator_vertical`). |
| `slider` | core | A value within a range, by steps: the mouse, the arrows, Page Up and Page Down, Home and End (`slider`). |
| `spinner` | core | Something is going on: named for assistive technology, it turns, or only breathes where the system asks for less motion (`spinner`). |
| `switch` | core | An on or off applied at once, read as a switch by assistive technology; its label flips it too (`switch`, `switch_labeled`). |
| `table` | core | Rows and columns under a header that stays in sight; a header sorts by its column, rows are selected with the mouse and the arrows (`table`, `Column`, `Sort`). |
| `tabs` | core | A row that switches between panels: the chosen tab marked, one Tab stop, the arrows move between tabs; with words or icons (`tabs`, `tabs_icons`). |
| `text-field` | core | One line of text round a GPUI Kit `InputState`, in a form field: label that focuses it, placeholder, hint or error under it, disabled (`field`, `text_input`, `text_field`). |
| `textarea` | core | Several lines round a GPUI Kit `TextareaState`: it grows with its text up to a height, then scrolls; same label, hint and error as the text field (`textarea`). |
| `toast` | core | A notification on glass at the foot of the window, in a tone, with an optional action: it goes away after the time chosen or stays while hovered, an error stays until it is closed, a long one opens whole on a click and is copied; it stands above a bar at the foot of the page that says where it is; it never takes the focus and is read out (`toast`, `toast_layer`, `toasts_above`). |
| `tooltip` | core | A short text about a control, on hover and on keyboard focus after a short delay; Escape hides it (`tooltip_button`, `explained` for a control of your own, `tip` for a long text, and GPUI Kit's `Tooltip` on every icon button). |
| `tree` | core | Rows that hold others, opened and closed: one stop of the Tab key, where the arrows, Home, End and the first letters move, Enter chooses and the Menu key opens a row's menu; a list of files is put by folder (`tree`, `TreeRow`, `by_folder`). |
| `usage` | agents | How much of a plan or a context is used: a meter with its pace, a quota card and banner, a ring, turning amber then red as it fills (`usage::meter`, `usage::meter_card`, `usage::context_ring`). |

### pyside

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | gallery | A message inside the page: info, success, warning or error with its colour and icon, a title, a text and an optional action. |
| `badge` | gallery | A small label or count: neutral, accent, success, warning or danger, each keeping a contrast of 4.5:1. |
| `button` | core | Qt Quick's Button, which Enter presses as Space does: secondary, primary (AccentButton), quiet (flat), danger (DangerButton), disabled, with an icon or an icon alone. |
| `card` | core | A framed group in the theme's surface colour: a title, its content, then optional actions. |
| `checkbox` | core | Qt Quick's CheckBox, dressed by the window's palette: on, off and mixed (tristate), its label toggling it too, Space. |
| `collapsible` | gallery | A header that shows or hides what is under it: a click, Enter or Space; assistive technology hears whether it is open. |
| `confirm-dialog` | core | A dialog that asks before an action: the focus on the safe answer, the other in the danger colour, Escape cancels. |
| `dialog` | gallery | Qt Quick's Dialog with a title, content and actions: the focus stays inside, Escape closes it and gives the focus back. |
| `dropdown-menu` | gallery | A Button that opens Qt Quick's Menu: Actions with their shortcuts, separators, a checked and a disabled item; Escape closes it. |
| `empty-state` | gallery | What a page shows when it has nothing yet: an icon, a title, a text and an optional action. |
| `list` | gallery | Qt Quick's ListView with one or several rows selected in the accent: arrows, Home, End and typing move; Enter or a double click opens a row. |
| `progress-bar` | core | Qt Quick's ProgressBar, dressed by the window's palette: a value, or indeterminate when the total is unknown. |
| `radio-group` | gallery | Qt Quick's RadioButtons in a group with one tab stop, on the chosen one; the arrows move to the next or previous choice and choose it. |
| `select` | core | Qt Quick's ComboBox, opened by Enter, Space or Alt+Down; the arrows and the first letters move, Escape closes it without changing the value. |
| `separator` | gallery | Qt Quick's ToolSeparator in the theme's border colour, horizontal or vertical. |
| `slider` | core | Qt Quick's Slider with a step: the arrows move a step, Page Up and Page Down a tenth of the range, Home and End to its ends. |
| `spinner` | gallery | Qt Quick's BusyIndicator with a label for assistive technology; it stops with the task and only fades where the system asks for less motion. |
| `switch` | core | Qt Quick's Switch, which tells assistive technology its state in words; Space and its label toggle it. |
| `table` | gallery | Qt Quick's TableView under a HorizontalHeaderView: the header stays in sight, a column's header sorts by it, a click or the arrows select a row. |
| `tabs` | core | Qt Quick's TabBar and TabButtons: the selected tab marked, one tab stop for the row, the arrows moving between the tabs. |
| `text-field` | gallery | Qt Quick's TextField in a FormField: its label above, which focuses and names it, a placeholder, and a hint or an error under it. |
| `textarea` | gallery | Qt Quick's TextArea, which grows with its text up to a number of lines and then scrolls, with the label, hint and error of a FormField. |
| `toast` | gallery | Notifications in the corner that go away after a few seconds or stay while hovered: info, success, warning, error, an optional action. |
| `tooltip` | gallery | Qt Quick's ToolTip, shown after a short delay on hover and on keyboard focus, hidden by Escape. |

### slint

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | core | Alert: a message inside the page, as Windows' info bar, with info, success, warning and error looks and their icons, a title, a text and an optional action. |
| `badge` | core | Badge: a small label or count, neutral, accent, success, warning or danger. |
| `button` | core | Button: standard (secondary), accent (primary), subtle (quiet) and danger looks, a disabled state, an icon with its text or an icon alone named by `label`, an optional tooltip and an icon after the text; Enter and Space press it. |
| `card` | core | Card: a setting card in the theme's tile colour, with an icon, a title and a description on the left and its controls on the right; Panel holds its content under its title. |
| `checkbox` | core | CheckBox: on, off or mixed (`mixed`, for a box over others when only some are ticked), with a disabled state; a click on the box or its text, or Space, toggles it, and a mixed box becomes ticked. |
| `collapsible` | core | Collapsible: a header that shows or hides its content, as Windows' expander; a click, Enter or Space opens and closes it, and screen readers hear whether it is open. |
| `confirm-dialog` | core | ConfirmDialog: a dialog before an action that cannot be undone, with the action in the danger colour and the focus on the safe answer; Escape answers it too. |
| `dialog` | core | Dialog: a modal panel over the window with a title, a message, extra content and two buttons; Tab stays inside, Escape cancels, and the page gives the focus back to what opened it. |
| `dropdown-menu` | core | DropdownMenu: a button that opens a menu of `MenuEntry` items, with separators, a checked item, a disabled item and shortcuts shown on the right. Enter, Space or Down open it on its first item; the arrows, Home and End move, Enter or a click choose, and Escape closes it and gives the focus back to the button. |
| `empty-state` | core | EmptyState: an icon, a title, a text and an optional action, centred, for a page or a list that has nothing yet. |
| `list` | core | ListBox: a list of texts, one row selected or several (`multiple`), marked in the accent; the arrows, Page Up, Page Down, Home, End and the first letters of an item move the selection, Ctrl and Shift with a click or the keys select several rows, Ctrl+A all of them, and Enter or a double click opens the row. |
| `progress-bar` | core | ProgressBar: how far a task has gone, from 0 to 1, with its value for screen readers, or a bar that runs across it while the total is unknown (`indeterminate`), still where the system asks for less motion. |
| `radio-group` | core | RadioGroup: one choice among a few, all in sight; Tab reaches the group once and the arrows move the choice. |
| `select` | core | Select: one choice from a list in a popup. A click, Enter, Space, Alt+Down or the arrows open it; there the arrows, Page Up, Page Down, Home, End and the first letters of a choice move the highlight, Enter or a click choose it, and Escape closes the list without changing the value. |
| `separator` | core | Separator: a line in the divider colour, horizontal or vertical. |
| `slider` | core | Slider: a value between two bounds, with a step; the arrows, Page Up, Page Down, Home and End move it, and the gallery shows its value beside it. |
| `spinner` | core | Spinner: Slint's spinner in the accent colour with an optional text, named for screen readers; it goes when `running` ends, and stands still where the system asks for less motion. |
| `switch` | core | Switch: on or off, applied at once, read as a switch with its state; a click on it or its text, or Space, toggles it. |
| `table` | core | Slint's StandardTableView in its Fluent style, exported by ui/components/table.slint: the header stays while the rows scroll, a click on a header sorts by its column (the page sorts the rows: the gallery asks Rust, which sorts numbers as numbers), and the mouse and the arrows select a row. |
| `tabs` | core | Tabs: a row of tabs over the panel of the selected one, given as children; the selected tab is marked in the accent, Tab reaches the row once, on the selected tab, the left and right arrows, Home and End move between the tabs and Enter or Space opens one; a click opens a tab and gives the row the focus. Slint's TabWidget does neither of the last two. |
| `text-field` | core | TextField: one line of text under its label, with a placeholder, a hint or an error message under the field and a disabled state; a click on the label puts the focus in it (`label-shown: false` keeps the label for screen readers only); Enter calls `accepted`. |
| `textarea` | core | TextArea: several lines of text with its label above (a click on it focuses the area), a placeholder, and a hint or an error under it; it grows with its text from `min-lines` to `max-lines`, then scrolls and keeps the caret in view. |
| `toast` | core | A notification at the bottom right of the window: `ToastState.show(severity, title, text, action)` from Slint or Rust, with info, success, warning and error looks, an optional action and a close button. It goes away after five seconds, stays while hovered, never takes the focus and is announced as a live region; ui/app.slint lays the ToastLayer over the window. |
| `tooltip` | core | A short text under a control, shown after a short delay on hover and on keyboard focus, hidden by Escape. The Button has one (`tooltip`); another control holds a TooltipTrigger, and ui/app.slint lays the TooltipLayer over the window. |

### winui

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | core | A message inside the page: WinUI's InfoBar, info, success, warning or error with its icon, a title, a text and an optional action. |
| `badge` | core | A small count: WinUI's InfoBadge in its Informational (neutral), Attention (accent), Success, Caution (warning) and Critical (danger) styles. |
| `button` | core | Runs an action: WinUI's Button, primary (AccentButtonStyle), secondary, quiet (SubtleButtonStyle) or danger (DangerButtonStyle, Styles/Button.xaml), with an icon and text or an icon alone. |
| `card` | core | A framed group: a Border with CardStyle (Styles/Card.xaml), in the theme's card colours, holding a title, content and actions. |
| `checkbox` | core | A yes or no applied later, as in a form: WinUI's CheckBox, on, off or mixed (IsThreeState). |
| `collapsible` | core | A header that shows or hides what is under it: WinUI's Expander, opened with a click, Enter or Space. |
| `confirm-dialog` | core | A dialog that asks before an action: a ContentDialog whose default is the safe answer and whose destructive answer has DangerButtonStyle. |
| `dialog` | core | A window over the app with a title, content and actions: WinUI's ContentDialog, which keeps the focus, closes with Escape and gives the focus back. |
| `dropdown-menu` | core | A menu opened from a button: WinUI's DropDownButton with a MenuFlyout of items, separators, a checked item, a disabled item and shortcuts. |
| `empty-state` | gallery | What a page shows when it has nothing yet: an icon, a title, a text and an optional action. |
| `list` | core | A list of items, one or several selected: WinUI's ListView in Extended mode; the gallery adds Enter, double click and typing to open and find items. |
| `progress-bar` | core | How far a task has gone: WinUI's ProgressBar with its value beside it, or indeterminate when the total is unknown. |
| `radio-group` | core | One choice among a few, all in sight: WinUI's RadioButtons, one tab stop, moved and chosen with the arrows. |
| `select` | core | One choice from a drop-down list: WinUI's ComboBox, opened with Enter, Space or Alt+Down and closed with Escape. |
| `separator` | core | A line between groups: a Rectangle with HorizontalSeparatorStyle or VerticalSeparatorStyle (Styles/Separator.xaml). |
| `slider` | core | A value within a range: WinUI's Slider with a step and its value beside it; the gallery adds Page Up and Page Down (VolumeSlider_PreviewKeyDown). |
| `spinner` | core | Something is going on, for how long nobody knows: WinUI's ProgressRing with an accessible name, active while the task runs. |
| `switch` | core | An on or off applied at once, as for a setting: WinUI's ToggleSwitch, which says its state in words. |
| `table` | gallery | Rows and columns under a header that stays in sight, sorted from the header, a row selected with the mouse or the arrows; written on a ListView, as WinUI 3 has no data grid. |
| `tabs` | core | Switches between panels of one page: WinUI's SelectorBar, one tab stop; the gallery opens the tab the arrows move to (FileTabs_GotFocus). |
| `text-field` | core | One line of text: WinUI's TextBox with its Header, a placeholder and a Description that holds the hint, or the error in the critical colour. |
| `textarea` | core | Several lines of text: a TextBox with AcceptsReturn and wrapping, which grows with its text up to MaxHeight and then scrolls. |
| `toast` | gallery | A notification that goes away by itself: ToastHost stacks InfoBars that stay while hovered or focused, never take the focus and are announced. |
| `tooltip` | core | A short text about a control: WinUI's ToolTipService.ToolTip, shown on hover and on keyboard focus after a short delay. |

### zgx

| Component | Module | What it is |
| --- | --- | --- |
| `alert` | core | A message inside the page, a callout or a banner: info, success, warning, error and neutral tones with their icons, a title, a text and an optional action. |
| `badge` | core | A small label or count: tones, looks and shapes, counts, dots and tags. |
| `button` | core | A button that runs an action: primary, secondary, ghost and danger tones, three sizes, an icon beside its text or alone with an accessible name, and a busy state. |
| `card` | core | A framed group on the theme's surface colour (raised, sunken or overlay) that holds a title, content and actions, and may be selected. |
| `checkbox` | core | A yes or no applied later, in a form: on, off and mixed, its label toggling it too, with a line under the label saying more. |
| `collapsible` | core | A header that shows or hides what is under it: a click, Enter or Space opens and closes it, its chevron turns, and assistive technology hears whether it is open. |
| `confirm-dialog` | core | A dialog that asks before an action: a destructive one has its confirm in the danger colour and starts on Cancel, and Escape cancels. |
| `dialog` | core | A window over the app with a title, content and actions: the focus stays inside, Escape closes it and the focus goes back to what opened it. |
| `dropdown-menu` | core | A menu opened from a button, with headings, separators, checked, disabled and danger items and their shortcuts, moved with the arrows. |
| `empty-state` | core | What a page shows when it has nothing yet: an icon, a title, a text and optional actions. |
| `list` | core | A list box of items, one chosen or several, the choice in the theme's accent: arrows, Home, End and first letters move, Enter or a double click opens an item. |
| `progress-bar` | core | How far a task has gone, as a bar: its value shown, or an indeterminate sweep while the total is unknown. |
| `radio-group` | core | One choice among a few, all in sight: one Tab stop for the group, the arrows moving and choosing. |
| `select` | core | One choice from a drop-down list: a field-shaped button showing the chosen option, opening the options as a menu, with a label, hint and error. |
| `separator` | core | A hairline between groups, across or down, stronger for the rule that divides a page, or with a word in it. |
| `slider` | core | A value within a range, with a step and its value shown; the arrows, Page Up and Page Down, Home and End move it. |
| `spinner` | core | Something is going on, for how long nobody knows: an indeterminate ring with a label for assistive technology, still where motion is reduced. |
| `switch` | core | An on or off applied at once, as a setting is: the label toggles it too, and assistive technology hears its state. |
| `table` | core | Records in rows under a header that stays in sight as they scroll, on zgx's data grid: a header sorts its column, the mouse and the arrows select rows. |
| `tabs` | core | Switches between the views of one thing, underline or pill, the chosen tab marked by an indicator; one Tab stop, the arrows move between tabs. |
| `text-field` | core | One line of text under its label, with a placeholder, a hint and an error message under it, sizes and a disabled state. |
| `textarea` | core | Several lines of text that grow with what is typed up to a cap and then scroll, with the text field's label, hint and error. |
| `toast` | core | A notification that goes away by itself, kept while hovered, with info, success, warning and error tones and an optional action; it never takes the focus. |
| `tooltip` | core | A short text about a control, in the theme's look, shown as the pointer rests on it after a short delay and hidden by any key; its words may follow a state or the locale. |

### bubbletea

| Component | Module | What it is |
| --- | --- | --- |
| `agent-demo` | agents | A Source that plays a sample exchange from a script (Player): reasoning, a plan, three tool calls, one of which asks first, so that a conversation is alive before a real agent is plugged in; its sample is in English only. |
| `agent-model` | agents | What the agent components share: the conversation as plain data and Apply, the pure function that applies an event to it, the Source a real agent implements, the clocks (a manual one for tests), and the Look the components draw with: the theme, the texts and the time, with the state marks. |
| `approval` | agents | An approval (ApprovalView): a card where the agent asks before a tool runs, with the tool in its title, the risk, what the call would touch and three choices, Allow once, Always allow and Deny, in the warning colour (the danger colour for a high risk). |
| `checkbox` | gallery | A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII): Checkbox keeps whether it is ticked, Enter or Space ticks and unticks it. |
| `code-block` | agents | A code block (CodeView): the name of its language above it, then its lines with their numbers; a line too long for the width is cut with an ellipsis, and nothing scrolls sideways. |
| `composer` | agents | The composer, on Bubbles' textarea (Composer): the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one line that grows to five, then scrolls; Ctrl+J adds a line, and the page sends the message on Enter. |
| `conversation` | agents | The conversation (ConversationView): the turns one under the other in a view that scrolls, which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below. |
| `dialog` | core | A dialog drawn over the screen (Dialog): a title, paragraphs or rows of a key and what it does, and buttons; ← → or Tab move between the buttons, Enter or Space presses one, Esc closes it without a choice, and the last button of a dialog that deletes something is in the danger colour. |
| `diff` | agents | A change to a file (DiffView): its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours. |
| `list` | gallery | A selectable list, on Bubbles' list (List): ↑ ↓ (k j), Home and End move the cursor, Enter or Space chooses the item under it; the cursor's row is in the accent while the list has the focus. |
| `message` | agents | A message (MessageView): one turn, the speaker's name on a line of its own, then its blocks in the order they came (text, reasoning, plan, tool calls, a note), two columns in. |
| `plan` | agents | The plan (PlanView): the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII). |
| `progress-bar` | gallery | A progress bar with its percentage, drawn by Bubbles' progress (Progress), `████████░░░░  40%` (`####----` in ASCII): ← → change it by a tenth, Enter or Space runs it to the end as a task would. |
| `reasoning` | agents | The reasoning (ReasoningView): `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text. |
| `spinner` | gallery | A spinner, on Bubbles' spinner (Spinner), one frame every tenth of a second while it turns, braille dots or `\| / - \` in ASCII: Enter or Space starts and stops it. |
| `status-line` | agents | The status line under the composer (StatusLine): the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing. |
| `streaming` | agents | Streaming text (StreamingView): an answer that arrives in pieces, wrapped at the width, with a `▍` mark at its end while it comes; the code between two ``` fences is drawn as a code block. |
| `table` | gallery | A table with a header row and a cursor row, on Bubbles' table (Table): ↑ ↓ (k j), Home, End, PgUp and PgDn move the cursor; its titles and cells are given when it is drawn, so that they follow the language. |
| `tabs` | gallery | A row of tabs, one open at a time (Tabs): ← → open the tab before or after, round the row; the open one is underlined, in the accent while the tabs have the focus, the others are muted. |
| `text-field` | gallery | A one-line text field, `[ text ]`, on Bubbles' textinput (TextField), with a placeholder while it is empty: while it has the focus it takes every key but Tab, Esc, Ctrl+B and Ctrl+C, which the shell keeps. |
| `toast` | core | A notification (Toast): a short message in a box on the theme's surface, its border in the colour of its kind, that goes away by itself after three seconds; a new one replaces the one on screen. |
| `tool-call` | agents | A tool call (ToolCallView): one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code); while it waits, its approval. |

### ftxui

| Component | Module | What it is |
| --- | --- | --- |
| `agent-demo` | agents | A Source that plays a sample exchange from a script (reasoning, a plan, three tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only. |
| `agent-model` | agents | What the agent components share: the conversation as plain data and Conversation::apply, the pure function that applies an event to it, the Source a real agent implements, and the rows and context the components draw with. |
| `approval` | agents | An approval: a card where the agent asks before a tool runs, with the tool, what it would touch, the risk and three choices, Allow once, Always allow and Deny, in the warning colour (the danger colour for a high risk). |
| `button` | core | A button, `[ Restore the defaults ]`, in the focus style while it has the focus: Enter or Space presses it, and so does a click. It is FTXUI's Button, drawn in the theme. |
| `checkbox` | core | A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII): Enter or Space ticks and unticks it, and so does a click. It is FTXUI's Checkbox, drawn in the theme. |
| `code-block` | agents | A code block: the name of its language above it, then its lines with their numbers; a line too long for the area is cut with an ellipsis, and nothing scrolls sideways. |
| `composer` | agents | The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one row, growing to five as lines are added, and ↑ in an empty composer brings back the last message sent. |
| `conversation` | agents | The conversation: the turns one under the other in a view that scrolls, which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below. |
| `dialog` | core | A confirmation dialog with a title, a message and two buttons: ← → or Tab choose a button, Enter or Space presses it, Esc cancels; a dialog that deletes something starts on Cancel. The app shows it in the middle of the screen. |
| `diff` | agents | A change to a file: its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours. |
| `list` | core | A selectable list in a box: ↑ ↓ (k j), Home, End, Page Up and Page Down move the selected row, Enter or Space picks it, a click selects and picks the row under it. It is FTXUI's Menu, in a box and in the theme. |
| `message` | agents | A message: one turn, the speaker's name on its own line, then its blocks in the order they came (text, reasoning, plan, tool calls), indented by two columns. |
| `plan` | agents | The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII). |
| `progress-bar` | core | A progress bar, `████████░░░░░░░░  50%` (`########--------` in ASCII), with its value: ← → change it by a tenth, Enter or Space fills it little by little, or stops it. |
| `radio-group` | core | Radio buttons on one row, `( ) System   (•) Dark   ( ) Light`: ← → choose the option before or after, Enter and Space the next one, a click the option under it. |
| `reasoning` | agents | The reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text. |
| `select` | core | A dropdown list, `[ English  ▾ ]`: ← → choose the value before or after, Enter or Space opens the list under the box, where ↑ ↓ move, Enter chooses and Esc closes; it closes by itself when the focus leaves. |
| `spinner` | core | A spinner beside a label, `⠋ Working…` (`\| Working...` in ASCII), one frame every tenth of a second while it turns: Enter or Space starts and stops it. |
| `status-line` | agents | The status line under the composer: the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing. |
| `streaming` | agents | Streaming text: an answer that arrives in pieces, wrapped at the width of the area, with a `▍` mark at its end while it comes; the code between two ``` fences is drawn as a code block. |
| `table` | core | A table in a box, with a header row: ↑ ↓ (k j), Home and End move the selected row, a click selects the row under it. Its columns are laid out by FTXUI's Table. |
| `tabs` | core | A row of tabs, ` General │ Display │ Advanced `: ← → (h l) open the tab before or after, a click the tab under it; the open one stands out, the others are muted. It is FTXUI's Menu, laid out in a row. |
| `text-field` | core | A one-line text field in a box: letters are typed in (q and ? too, while it has the focus), ← → Home End move the cursor, Backspace and Delete erase, Enter sends the text. It is FTXUI's Input, in a box and in the theme. |
| `toast` | core | A notification: a toast in a small box, in the colour of its kind, which the app shows at the bottom right of the content and takes away by itself after three seconds. |
| `tool-call` | agents | A tool call: one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code). While it waits for an answer, it is drawn as its approval. |

### ink

| Component | Module | What it is |
| --- | --- | --- |
| `agent-demo` | agents | An AgentSource that plays a sample exchange from a script on the clock (reasoning, a plan, tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only. |
| `agent-model` | agents | What the agent components share: the conversation as plain data and applyEvent, the pure function that applies an event to it, the AgentSource a real agent implements and the session that joins it to the conversation on a clock, and the marks, lines and numbers the components draw with. |
| `approval` | agents | Approval: a card where the agent asks before a tool runs: the tool, what it would touch, the risk (low, medium, high) and three choices, Allow once, Always allow and Deny. |
| `button` | core | A button, shown as [ Label ]: Enter or Space presses it. |
| `checkbox` | core | A checkbox: Space or Enter ticks and unticks it. |
| `code-block` | agents | Code block: code with the name of its language above it and line numbers. |
| `composer` | agents | Composer: the field where a message is written, after its prompt mark ">", with a placeholder while it is empty; it grows from one line to five: Enter sends, Ctrl+J or Alt+Enter adds a line, ↑ in an empty composer brings back the last message sent. |
| `conversation` | agents | Conversation: the turns in a viewport that scrolls, which follows the latest line while the reader is at the bottom and marks "↓ new" when something arrives below; with the focus, ↑↓ choose a block that folds and Enter or Space folds or unfolds it. |
| `dialog` | core | A dialog: a framed box over the screen with a title, a body and buttons. ← → or Tab move between the buttons, Enter or Space presses the chosen one, Esc cancels. |
| `diff` | agents | Diff: a change to a file: its path and its counts (+2 -1), then the lines with their numbers, + for an added line and - for a removed one. |
| `list` | core | A selectable list: ↑↓ (or k j), Home and End move the selection, Enter or Space chooses the row. |
| `message` | agents | Message: one turn, who speaks on its own line (You, Assistant), then its blocks in the order they came, indented by two columns: text and code, reasoning, the plan, tool calls and their approvals. |
| `plan` | agents | Plan: the agent's task list with a count of what is done (Plan 1/3), each task with the mark of its state. |
| `progress-bar` | core | A progress bar: a track of a width, filled in proportion to a value from 0 to 1, with the percentage after it. |
| `radio-group` | core | Radio buttons in a row, for a setting: ← → (or h l) choose the previous or next value, Enter or Space the next one. |
| `reasoning` | agents | Reasoning: "Thinking… 3 s" and the thought as it grows while the model thinks, then folded as "▸ Thought for 4 s"; unfolded ("▾"), its text. The conversation unfolds it with Enter or Space. |
| `select` | core | A drop-down value for a setting with a few choices, shown as [ English ▾ ]: ← → (or h l) step through the values, Enter or Space go to the next one. |
| `spinner` | core | A spinner: a turning mark before a label while something runs. Stopped, it shows the label alone. |
| `status-line` | agents | Status line: the model's name, the context used over its limit with a percentage, and what the agent is doing. The meter turns to the warning colour from 80 % and to danger from 95 %. |
| `streaming` | agents | Streaming text: text that arrives in pieces, with a ▍ mark at its end while it comes. It wraps at the width of its box. |
| `table` | core | A table: a header, a rule, then rows; ↑↓ (or k j), Home and End move the selected row, Enter or Space chooses it. |
| `tabs` | core | Tabs: ← → (or h l), Home and End change the open tab; the page shows what belongs to it. |
| `text-field` | core | A one-line text field. With the focus it takes every printable key (so q and the digits type, they do not quit or change page); ← → Home End move the cursor, Backspace and Delete erase, Enter submits. |
| `toast` | core | A notification (a toast): a short message in a framed box that the shell shows over the bottom right of the content and takes away by itself after a few seconds (useToast). |
| `tool-call` | agents | Tool call: one line with the mark of its state, the tool's name, a summary of its arguments and, on the right, the answer its approval got and its duration. |

### opentui

| Component | Module | What it is |
| --- | --- | --- |
| `agent-demo` | agents | An AgentSource that plays a sample exchange from a script on the clock (reasoning, a plan, tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only. |
| `agent-model` | agents | What the agent components share: the conversation as plain data and applyEvent, the pure function that applies an event to it, the AgentSource a real agent implements and the session that joins it to the conversation on the renderer's clock, and the marks, lines and numbers the components draw with. |
| `approval` | agents | Approval: a card where the agent asks before a tool runs: the tool, what it would touch, the risk (low, medium, high) and three choices, Allow once, Always allow and Deny. |
| `button` | core | A button, shown as [ Label ]: Enter or Space presses it, and so does a click. |
| `checkbox` | core | A checkbox: Space or Enter ticks and unticks it, and so does a click. |
| `code-block` | agents | Code block: code with the name of its language above it and line numbers. |
| `composer` | agents | Composer: the field where a message is written, after its prompt mark ">", with a placeholder while it is empty; it grows from one line to five: Enter sends, Ctrl+J or Alt+Enter adds a line, ↑ in an empty composer brings back the last message sent, and a paste goes in whole. |
| `conversation` | agents | Conversation: the turns in OpenTUI's scroll box, which follows the latest line while the reader is at the bottom and marks "↓ new" when something arrives below; with the focus, ↑↓ choose a block that folds and Enter or Space folds or unfolds it. |
| `dialog` | core | A dialog: a framed box over the screen with a title, a body and buttons. ← → or Tab move between the buttons, Enter or Space presses the chosen one, Esc cancels; a click presses a button. |
| `diff` | agents | Diff: a change to a file: its path and its counts (+2 -1), then the lines with their numbers, + for an added line and - for a removed one. |
| `list` | core | A selectable list: ↑↓ (or k j), Home and End move the selection, Enter or Space chooses the row; a click selects the row under the pointer. |
| `message` | agents | Message: one turn, who speaks on its own line (You, Assistant), then its blocks in the order they came, indented by two columns: text and code, reasoning, the plan, tool calls and their approvals. |
| `plan` | agents | Plan: the agent's task list with a count of what is done (Plan 1/3), each task with the mark of its state. |
| `progress-bar` | core | A progress bar: a track of a width, filled in proportion to a value from 0 to 1, with the percentage after it. |
| `radio-group` | core | Radio buttons in a row, for a setting: ← → (or h l) choose the previous or next value, Enter or Space the next one; a click chooses the value under the pointer. |
| `reasoning` | agents | Reasoning: "Thinking… 3 s" and the thought as it grows while the model thinks, then folded as "▸ Thought for 4 s"; unfolded ("▾"), its text. The conversation unfolds it with Enter or Space. |
| `select` | core | A drop-down value for a setting with a few choices, shown as [ English ▾ ]: ← → (or h l) step through the values, Enter, Space or a click go to the next one. |
| `spinner` | core | A spinner: a turning mark before a label while something runs. Stopped, it shows the label alone. It turns on the renderer's animation clock, which draws a frame only when a mark is due. |
| `status-line` | agents | Status line: the model's name, the context used over its limit with a percentage, and what the agent is doing. The meter turns to the warning colour from 80 % and to danger from 95 %. |
| `streaming` | agents | Streaming text: text that arrives in pieces, with a ▍ mark at its end while it comes. Given a width, it breaks its lines at spaces there, the mark glued to the last word so that it wraps with it. |
| `table` | core | A table: a header, a rule, then rows; ↑↓ (or k j), Home and End move the selected row, Enter or Space chooses it; a click selects the row under the pointer. |
| `tabs` | core | Tabs: ← → (or h l), Home and End change the open tab, and so does a click on one; the page shows what belongs to it. |
| `text-field` | core | A one-line text field, on OpenTUI's own input. |
| `toast` | core | A notification (a toast): a short message in a framed box that the shell shows over the bottom right of the content and takes away by itself after a few seconds (useToast). |
| `tool-call` | agents | Tool call: one line with the mark of its state, the tool's name, a summary of its arguments and, on the right, the answer its approval got and its duration. |

### ratatui

| Component | Module | What it is |
| --- | --- | --- |
| `agent-demo` | agents | A Source that plays a sample exchange from a script (reasoning, a plan, three tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only. |
| `agent-model` | agents | What the agent components share: the conversation as plain data and Conversation::apply, the pure function that applies an event to it, the Source a real agent implements, and the rows and context the components draw with. |
| `approval` | agents | An approval: a card where the agent asks before a tool runs, with the tool, what it would touch, the risk and three choices, Allow once, Always allow and Deny, in the warning colour (the danger colour for a high risk). |
| `button` | core | A button, `[ Restore the defaults ]`, in the focus style while it has the focus (button): Enter or Space presses it. |
| `checkbox` | core | A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII): Checkbox keeps whether it is ticked, Enter or Space ticks and unticks it. |
| `code-block` | agents | A code block: the name of its language above it, then its lines with their numbers; a line too long for the area is cut with an ellipsis, and nothing scrolls sideways. |
| `composer` | agents | The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one row, growing to five as lines are added, and ↑ in an empty composer brings back the last message sent. |
| `conversation` | agents | The conversation: the turns one under the other in a view that scrolls (View), which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below. |
| `dialog` | core | A confirmation dialog in the middle of the screen (Dialog), with a title, a message and two buttons: ← → or Tab choose a button, Enter presses it, Esc cancels; a dialog that deletes something starts on Cancel. |
| `diff` | agents | A change to a file: its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours. |
| `list` | core | A selectable list in a box (SelectList): ↑ ↓ (k j), Home and End move the selected row, which stays in view, in the accent while the list has the focus. |
| `message` | agents | A message: one turn, the speaker's name on its own line, then its blocks in the order they came (text, reasoning, plan, tool calls), indented by two columns. |
| `plan` | agents | The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII). |
| `progress-bar` | core | A progress bar, `████████░░░░  50%` (`########----` in ASCII), with its value (Progress): ← → change it by a tenth, Enter fills it little by little, or stops it. |
| `radio-group` | core | Radio buttons on one row, `( ) System   (•) Dark   ( ) Light` (radio): ← → choose the option before or after, Enter and Space the next one. |
| `reasoning` | agents | The reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text. |
| `select` | core | A dropdown list, `[ English  ▾ ]` (Select): ← → choose the value before or after, Enter opens the list under it, where ↑ ↓ move, Enter chooses and Esc closes. |
| `spinner` | core | A spinner beside a label, `⠋ Working…` (`\| Working...` in ASCII), one frame every tenth of a second while it turns (Spinner): Enter or Space starts and stops it. |
| `status-line` | agents | The status line under the composer: the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing. |
| `streaming` | agents | Streaming text: an answer that arrives in pieces, wrapped at the width of the area, with a `▍` mark at its end while it comes; the code between two ``` fences is drawn as a code block. |
| `table` | core | A table in a box with a header row (DataTable): ↑ ↓ (k j), Home and End move the selected row. |
| `tabs` | core | A row of tabs (TabBar): ← → (h l) open the tab before or after; the open one stands out, the others are muted. |
| `text-field` | core | A one-line text field in a box (TextField), with a placeholder while it is empty: letters are typed in (q and ? too, while it has the focus), ← → Home End move the cursor, Backspace and Delete erase. |
| `toast` | core | A notification: a toast at the bottom right of the content (Toast), in the colour of its kind, that goes away by itself after three seconds. |
| `tool-call` | agents | A tool call: one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code); while it waits, its approval. |

### terminalgui

| Component | Module | What it is |
| --- | --- | --- |
| `agent-demo` | agents | An IAgentSource that plays a sample exchange from a script (reasoning, a plan, three tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only. |
| `agent-model` | agents | What the agent components share: the conversation as records and Events.Apply, the pure function that applies an event to it, the IAgentSource a real agent implements with the session around it, the clocks, the state marks and the styled lines the components draw. |
| `approval` | agents | An approval: a card where the agent asks before a tool runs, with the tool, what it would touch, the risk and three choices, Allow once, Always allow and Deny, in the warning colour (the danger colour for a high risk). |
| `button` | core | A button, `[ Restore the defaults ]`, on Terminal.Gui's Button with no shadow and no hot key (AppButton): Enter, Space or a click presses it. |
| `card` | core | A titled box on the theme's surface with a short text (Card), and CardRow, which sets cards side by side while each keeps 24 columns, else one under the other. |
| `checkbox` | core | A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII), on Terminal.Gui's CheckBox (Tick): Enter, Space or a click ticks and unticks it. |
| `code-block` | agents | A code block: the name of its language above it, then its lines with their numbers; a line too long for the area is cut with an ellipsis, and nothing scrolls sideways. |
| `composer` | agents | The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one row, growing to five as lines are added, and ↑ in an empty composer brings back the last message sent. |
| `conversation` | agents | The conversation: the turns one under the other in a view that scrolls, which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below. |
| `dialog` | core | A confirmation in the middle of the screen, on the theme's surface (ConfirmDialog, over Modal, a dialog that opens without a loop of its own): ← → or Tab choose a button, Enter presses it, Esc cancels; a dialog that deletes something starts on Cancel. |
| `diff` | agents | A change to a file: its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours. |
| `list` | core | A selectable list in a titled box, on Terminal.Gui's ListView (SelectList): ↑ ↓ (k j), Home and End move, Enter or Space picks the row, a click picks the row under it. |
| `message` | agents | A message: one turn, the speaker's name on its own line, then its blocks in the order they came (text, code, reasoning, plan, tool calls, an approval, a note), indented by two columns. |
| `plan` | agents | The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII). |
| `progress-bar` | core | A progress bar with its percentage, `████████  50%` (`########` in ASCII), on Terminal.Gui's ProgressBar (Progress): ← → change it by a tenth, Enter fills it little by little, or stops it. |
| `radio-group` | core | Radio buttons on one row, `( ) System   (•) Dark   ( ) Light` (Choice): ← → (h l) choose the option before or after, Enter and Space the next one, a click the option under it. |
| `reasoning` | agents | The reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text. |
| `select` | core | A dropdown list, `[ English  ▾ ]` (Select): ← → choose the value before or after, Enter opens the list under the box, where ↑ ↓ move, Enter chooses and Esc closes; the open list pushes the page down. |
| `setting-row` | core | A row of a settings page (SettingRow): a label, the control or the value beside it, or under it when there is no room, and a hint under them; the label takes the accent while its control has the focus. |
| `spinner` | core | A spinner beside a label, `⠋ Working…` (`\| Working...` in ASCII), one frame every tenth of a second on the app's timers while it turns (Spinner): Enter, Space or a click starts and stops it. |
| `status-line` | agents | The status line under the composer: the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing. |
| `streaming` | agents | Streaming text: an answer that arrives in pieces, wrapped at the width of the area, with a `▍` mark at its end while it comes. |
| `table` | core | A table in a titled box with a header row, on Terminal.Gui's TableView (DataTable): ↑ ↓ (k j), Home and End move the selected row, a click selects the row under it. |
| `tabs` | core | Tabs, each showing a text, on Terminal.Gui's Tabs (TabBar): ← → (h l) open the tab before or after, a click the tab under it; the open one stands out, the others are muted. |
| `text-field` | core | A one-line text field in a titled box, on Terminal.Gui's TextField (TextBox): it takes every printable key while it has the focus, q and ? too; Enter sends its text, Tab or Esc leaves it. |
| `toast` | core | A notification: a small box on the theme's surface, its border in the success or the danger colour (Toast), which the app shows at the bottom right of its content for three seconds. |
| `tool-call` | agents | A tool call: one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code). |

### textual

| Component | Module | What it is |
| --- | --- | --- |
| `agent-demo` | agents | An AgentSource that plays a sample exchange from a script on the clock (reasoning, a plan, three tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only. |
| `agent-model` | agents | What the agent components share: the conversation as plain data and apply, the pure function that applies an event to it, the AgentSource a real agent implements and the session that joins it to the conversation on a clock, and the marks, lines and numbers the components draw with. |
| `approval` | agents | An approval: a card where the agent asks before a tool runs, with the tool, what it would touch, the risk and three choices, Allow once, Always allow and Deny (y, a, n), in the warning colour (the danger colour for a high risk). |
| `button` | core | A one-line button, `[ Restore the defaults ]`, in the accent, the danger colour for a dangerous action, and in the focus style while it has the focus (ActionButton): Enter, Space or a click presses it. |
| `checkbox` | core | A checkbox, `[✓] Send me a summary every week` (`[x]` in ASCII): CheckBox keeps whether it is ticked, Enter, Space or a click ticks and unticks it (Changed). |
| `code-block` | agents | A code block: the name of its language above it, then its lines with their numbers; a line too long for the area is cut with an ellipsis, and nothing scrolls sideways. |
| `composer` | agents | The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one row, growing to five as lines are added (Ctrl+J), and ↑ in an empty composer brings back the last message sent. |
| `conversation` | agents | The conversation: the turns one under the other in a view that scrolls, which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below; Enter folds and unfolds the selected block. |
| `dialog` | core | A confirmation dialog over the app (ConfirmDialog, a modal screen), with a title, a message and two buttons: ← → or Tab choose a button, Enter answers, Esc cancels; it starts on the answer that changes nothing. |
| `diff` | agents | A change to a file: its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours. |
| `list` | core | A selectable list in a box (SelectList, on Textual's OptionList): ↑ ↓ (k j) move the highlighted row, Enter or Space picks it (OptionSelected); the row is in the accent while the list has the focus. |
| `message` | agents | A message: one turn, the speaker's name on its own line, then its blocks in the order they came (text and code, reasoning, plan, tool calls), indented by two columns. |
| `plan` | agents | The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII). |
| `progress-bar` | core | A progress bar, `████████░░░░  60%` (`[#####-----]  60%` in ASCII), with its value (ProgressBar): set progress from 0.0 to 1.0. |
| `radio-group` | core | Radio buttons on one row, `( ) System   (•) Dark   ( ) Light` (Choice): ← → choose the option before or after, Enter and Space the next one, a click the one under it (Changed). |
| `reasoning` | agents | The reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text. |
| `select` | core | A dropdown list, `[ English  ▾ ]` (Dropdown): ← → choose the value before or after, Enter or Space opens the list under it, where ↑ ↓ move, Enter chooses and Esc closes (Changed). |
| `spinner` | core | A spinner beside a label, `⠋ Working` (`\| Working` in ASCII), one frame every tenth of a second while spinning is true (Spinner). |
| `status-line` | agents | The status line under the composer: the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing. |
| `streaming` | agents | Streaming text: an answer that arrives in pieces, wrapped at the width of the area, with a `▍` mark at its end while it comes. |
| `table` | core | A table in a box with a header row and a row cursor (Table, on Textual's DataTable): ↑ ↓ (k j) move, ← → scroll a wide table, Enter picks the row (RowSelected). |
| `tabs` | core | Panes behind a row of tabs (TabView with TabPane children, on Textual's TabbedContent): with the focus on the tabs, ← → open the tab before or after; the open one stands out, the others are muted. |
| `text-field` | core | A one-line text field in a box (TextField, on Textual's Input), with a placeholder while it is empty: every printable key goes into it, q and the digits too, and Enter submits it. |
| `toast` | core | A notification: toast(widget, message) shows Textual's toast in the corner of the screen, with a border in the colour of its kind, and it goes away by itself after four seconds. |
| `tool-call` | agents | A tool call: one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code); while it waits, its approval. |

### tview

| Component | Module | What it is |
| --- | --- | --- |
| `agent-demo` | agents | A Source that plays a sample exchange from a script on a clock (Player): reasoning, a plan, three tool calls, one of which asks first, so that a conversation is alive before a real agent is plugged in; its sample is in English only. |
| `agent-model` | agents | What the agent components share: the conversation as plain data and Apply, the pure function that applies an event to it, the Source a real agent implements, the clocks (the real one calls back in tview's loop, a manual one is for tests), and the Look the components draw with: the theme, the texts and the time, with the styled lines they return. |
| `approval` | agents | An approval: the card where the agent asks before a tool runs (ApprovalView), with the tool in its title, the risk, what the call would touch and three choices, Allow once, Always allow and Deny, in the warning colour (the danger colour for a high risk), and the primitive that takes its keys (Approval). |
| `button` | core | A button, tview's Button in the app's look (Button), `[ Label ]`, on the accent while it has the focus (in reverse video without colours): Enter, Space or a click presses it. |
| `checkbox` | gallery | A checkbox, tview's Checkbox in the app's look (Checkbox), `[✓] Send me a weekly summary` (`[x]` in ASCII): Enter, Space or a click ticks and unticks it. |
| `code-block` | agents | A code block (CodeView): the name of its language above it, then its lines with their numbers; a line too long for the width is cut with an ellipsis, and nothing scrolls sideways. |
| `composer` | agents | The composer, tview's TextArea in the app's look (Composer): the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one line that grows to five, then scrolls; Enter sends, Ctrl+J adds a line, and it takes no text while the agent answers. |
| `conversation` | agents | The conversation (ConversationView), a tview primitive: the turns one under the other in a view that scrolls, which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below; Enter, Space or a click folds a block, and a click on a choice answers an approval. |
| `dialog` | core | A dialog drawn over the screen and sized on its text (Dialog): a title, paragraphs or rows of a key and what it does, and buttons; ← → or Tab move between the buttons, Enter, Space or a click presses one, Esc closes it without a choice, and the button of a dialog that deletes something is in the danger colour. |
| `diff` | agents | A change to a file (DiffView): its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours. |
| `list` | gallery | A selectable list, tview's List in the app's look (List): ↑ ↓ (k j), Home and End move the cursor, Enter, Space or a click chooses the item under it; the cursor's row is in the accent while the list has the focus. |
| `message` | agents | A message (MessageView): one turn, the speaker's name on a line of its own, then its blocks in the order they came (text, reasoning, plan, tool calls, a note), two columns in. |
| `plan` | agents | The plan (PlanView): the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII). |
| `progress-bar` | gallery | A progress bar with its percentage (Progress), `████████░░░░  40%` (`####----` in ASCII): ← → change it by a tenth, Enter or Space runs it to the end as a task would, its owner moving it on at regular times. |
| `radio-group` | core | A choice among a few options side by side, as radio buttons (Choice), `( ) System   (•) Dark   ( ) Light`: ← → move to the option before or after, round the row, Enter or Space to the next one, and a click takes the one under the pointer. |
| `reasoning` | agents | The reasoning (ReasoningView): `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text. |
| `scroll-area` | core | A column of primitives that scrolls (Scroll), the content of a page, which tview does not have: it draws the lines in view and cuts what falls outside its box, and keeps the control that has the focus in view with its group; the wheel scrolls it, and ↑ ↓, Home and End while none of its controls has the focus. |
| `select` | core | A dropdown, tview's DropDown in the app's look (Select), `[ English              ▾ ]`: Enter or Space opens its list, where ↑ ↓ move and Enter chooses, and ← → change the choice without opening it; letters stay the shell's, where tview would search the list. |
| `setting-row` | core | A setting (Field): a label and, beside it, the control that sets it or the text that shows it, the control going under the label when the two do not fit side by side; the label takes the focus style while its control has the focus. |
| `spinner` | gallery | A spinner with a text beside it (Spinner), braille dots or `\| / - \` in ASCII: Enter or Space starts and stops it, its owner turning it at regular times. |
| `status-line` | agents | The status line under the composer (StatusLine): the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing. |
| `streaming` | agents | Streaming text (StreamingView): an answer that arrives in pieces, wrapped at the width, with a `▍` mark at its end while it comes; the code between two ``` fences is drawn as a code block. |
| `table` | gallery | A table with a header that stays in place and a cursor row, tview's Table in the app's look (Table): ↑ ↓ (k j), Home and End move the cursor, a click takes a row; its titles and cells are given by the page, so that they follow the language. |
| `tabs` | gallery | A row of tabs, one open at a time, with the text of the open one under it (Tabs): ← → open the tab before or after, round the row, a click opens the one under the pointer; the open one is underlined, in the focus style while the tabs have the focus. |
| `text-field` | gallery | A one-line text field, tview's InputField in the app's look (TextField), with a placeholder while it is empty: while it has the focus it takes every key but Tab, Esc, ↑ ↓, PgUp, PgDn, Ctrl+B and Ctrl+C, which the shell keeps. |
| `toast` | core | A notification (Toast): a short message in a box over the bottom right corner of the screen, its border in the colour of its kind, that goes away by itself after three seconds; a new one replaces the one on screen, and it never takes the focus. |
| `tool-call` | agents | A tool call (ToolCallView): one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code); while it waits, its approval. |
<!-- /create-bodyshell docs: components -->
