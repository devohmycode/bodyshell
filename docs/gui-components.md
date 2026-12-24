# The base components of a windowed app

What every windowed template offers: the same 24 base components, under the same names, shown on the Components page
and declared to the tool. The fifteen windowed templates are `vue`, `react`, `svelte`, `solid`, `angular`, `avalonia`,
`winui`, `flutter`, `pyside`, `zgx`, `gpui`, `slint`, `gpui-ce`, `dioxus` and `egui`.

This list does for the windowed templates what the nine base components of [tui-shell.md](tui-shell.md) do for the
terminal ones. All nine are in it, under the same names.

The base is a floor, not a ceiling. A template keeps every other component it has, in its modules, profiles and
registries:
- vue and react keep all of theirs (91 and 90 once the base was complete);
- no component is renamed or removed: a common name is added as an alias, so registry addresses stay as they are.

Status: validated on 2026-12-05.

## Rules

1. **The same list everywhere.** Every windowed template has the 24 components below, whatever its toolkit.
2. **The same names everywhere.** The name in the table is the component's name in every template. A template that
   already ships a component under another name keeps it, and the common name becomes an alias:
   - `checkbox-control` in vue answers to `checkbox`;
   - aliases go in `components.items.<name>.aliases` in the manifest;
   - `add`, `show` and `list --components` then find the component under the common name. The component tables
     that `docs` writes still show the template's own names.
3. **The toolkit's control first.** Where the toolkit has the control, the template uses it, dressed by the theme:
   - WinUI `ToggleSwitch`, Qt Quick `Switch`, Flutter `Switch`, egui `toggle_value`, and so on;
   - the template writes a component itself only where its toolkit has none (often the toast, the alert, the badge
     and the empty state), or where the toolkit's control cannot do what the tables below ask: Slint's `ComboBox`
     and `TabWidget`, gpui-component's `TabBar` and `List`;
   - one exception: `zgx` keeps its own design system (`ui/ds`), which draws its checkbox, switch, select, slider and
     tabs although zgx has them, decided on 2026-12-05.
4. **Shown.** Each component is on the Components page (module `gallery`) with the states the table names (disabled,
   error, mixed…), in both themes and both languages. Its block there is marked
   `@bodyshell-example <name>` … `@bodyshell-example-end`:
   - `<name>` is the component's own name, the one that holds the alias: `checkbox-control` in vue, not
     `checkbox`;
   - the marker line holds the marker alone; a comment goes on the next line;
   - the marker text never appears anywhere else in a gallery file, not even quoted in a comment: the tool reads it
     wherever it is, and the generator drops every line that holds it.
5. **Declared.** The tool must list the same 24 names for every windowed template:
   - web templates find their components in `components.dir`;
   - native templates list them by hand in `components.items`, with their `files` and a description;
   - a toolkit control has no file of its own, so its `files` name the file where its look is set: the theme or the
     shared styles (`lib/theme/app_theme.dart` in flutter, `App.xaml` in winui).
6. **Tested.** The behaviour in the table is covered by a test wherever the stack can drive its interface in a test
   (web, Flutter, Qt Quick, egui, WinUI through UI Automation…). Where it cannot, the README says what was checked by
   hand. The web templates `vue`, `react`, `solid` and `angular` drive their Components page in Chromium:
   - their tests are in `tests/components`, in the `gallery` module, and `verify` runs them when a project has it
     (`npm run test:components`);
   - the four share one list of checks, `checks.ts`, `base-components.spec.ts` and `warm-up.setup.ts`, the same file
     in each (`scripts/check-component-tests.mjs` compares them, in CI); `gallery.ts`, each template's own, says
     where every sample is on its page;
   - besides the keyboard, the focus, the roles and names, Escape and the disabled states the tables ask for, an
     accessibility audit (axe) of each part of the page that shows a base component must find nothing, in the light
     and the dark theme.
7. **Like the rest of the app.** Every text is a key in English and French, every colour comes from the theme's
   tokens, the contrasts of `tokens.json` hold, and every control has an accessible name.
   Apply the [interaction rules](interactions.md) when focus, language, motion or transparency changes.
8. **Where the code lives.** A component the template writes itself follows the template's own layout:
   - its own file in the components folder where the template has one file per component;
   - one shared file where the template keeps its widgets together (`src/widgets.rs` in egui);
   - the module of general components when the template has one (`controls` in the web templates), otherwise the
     module that already holds its components (`core` in dioxus and slint, `gallery` elsewhere).
   A toolkit control needs no file of its own: its styling sits with the theme.

## The 24 components

### Acting and typing

| Name | What it is | It must |
| --- | --- | --- |
| `button` | Runs an action. | Have primary, secondary, quiet (ghost) and danger looks, a disabled state, an icon with text and an icon alone (with an accessible name); answer Enter and Space. |
| `text-field` | One line of text, with its label. | Show a placeholder, a hint and an error message under the field; have a disabled state; the label focuses the field. |
| `textarea` | Several lines of text. | Grow with its text up to a height, then scroll; same label, hint and error as `text-field`. |

### Choosing

| Name | What it is | It must |
| --- | --- | --- |
| `checkbox` | A yes or no that is applied later (a form). | Have on, off and mixed; the label toggles it too; answer Space. |
| `switch` | An on or off applied at once (a setting). | Show its state in words for assistive technology; answer Space; the label toggles it too. |
| `radio-group` | One choice among a few, all in sight. | Move and choose with the arrows; one tab stop for the group. |
| `select` | One choice from a drop-down list. | Open with Enter, Space or Alt+Down; move with the arrows and by typing the first letters; close with Escape without changing the value. |
| `slider` | A value within a range. | Have a step and show its value; answer the arrows, Page Up and Page Down, Home and End. |
| `tabs` | Switches between panels of one page. | Mark the selected tab; move between tabs with the arrows; one tab stop for the row. |
| `list` | A list of items, one or several selected. | Move with the arrows, Home and End and by typing; open the item with Enter or a double click; show the selection in the theme's accent. |
| `table` | Rows and columns, under a header. | Keep the header in sight while the rows scroll; sort by a column from its header; select a row with the mouse and the arrows. |

### On top of the page

| Name | What it is | It must |
| --- | --- | --- |
| `dialog` | A window over the app, with a title, content and actions. | Keep the focus inside while open; close with Escape; give the focus back to what opened it. |
| `confirm-dialog` | A dialog that asks before an action. | Put the focus on the safe answer; mark the destructive answer in the danger colour; treat Escape as "cancel". |
| `dropdown-menu` | A menu opened from a button. | Hold items, separators, a checked item, a disabled item and the items' shortcuts; move with the arrows; choose with Enter; close with Escape and give the focus back. |
| `tooltip` | A short text about a control. | Show on hover and on keyboard focus, after a short delay; hide with Escape. |

### Telling what happens

| Name | What it is | It must |
| --- | --- | --- |
| `progress-bar` | How far a task has gone. | Show its value; have an indeterminate state when the total is unknown. |
| `spinner` | Something is going on, for how long nobody knows. | Carry a label for assistive technology; stop when the task ends; move less where the system asks for reduced motion. |
| `toast` | A notification that goes away by itself. | Go away after a few seconds, or stay while hovered (an error may stay until it is closed); have info, success, warning and error looks and an optional action; never take the focus; be announced to assistive technology. |
| `alert` | A message inside the page. | Have info, success, warning and error looks, each with its icon; hold a title, a text and an optional action. |
| `badge` | A small label or count. | Have neutral, accent, success, warning and danger looks. |
| `empty-state` | What a page shows when it has nothing yet. | Hold an icon, a title, a text and an optional action. |

### Arranging

| Name | What it is | It must |
| --- | --- | --- |
| `card` | A framed group. | Hold a title, content and optional actions, in the theme's surface colour. |
| `separator` | A line between groups. | Exist horizontal and vertical. |
| `collapsible` | A header that shows or hides what is under it. | Open and close with a click, Enter or Space; tell assistive technology whether it is open. |

## Recommended where the toolkit has them

Not required. Where a template has one of these, it uses this name and shows it in the gallery:

- `popover`, `number-field`, `segmented-control`, `combo-box`, `context-menu`;
- `avatar`, `kbd`, `skeleton`;
- `date-picker`, `color-picker`;
- `breadcrumb`, `accordion`, `tree`, `search-field`, `toggle-button`.

## Not covered here

These are not part of the base:
- The domain modules: agents, usage, files, media, generation and editor. They are in vue and react; gpui-ce has its
  agents pages.
- The shell itself: title bar, navigation pane and pages. Each template's README describes its own.

## Names already in use

The common name, and the names the web templates use today for the same component. A name in the right column
becomes an alias.

| Common name | Today |
| --- | --- |
| `checkbox` | `checkbox-control` (vue, svelte) |
| `switch` | `switch-control` (vue, svelte) |
| `slider` | `slider-control` (vue, svelte) |
| `select` | `menu-select` (vue, svelte), `native-select` (react, solid, angular) |
| `textarea` | `text-area` (vue, svelte) |
| `text-field` | `form-field`, the field with its label, hint and error (react, solid, angular) |
| `progress-bar` | `progress` (react, solid, angular) |
| `toast` | `toast-host` (vue, svelte) |
| `table` | `data-table` (vue, react, svelte) |
| `kbd` | `kbd-key` (vue, svelte) |
| `skeleton` | `skeleton-block` (vue, svelte) |

## Where each template stands

**On 2026-12-05.** All fifteen windowed templates declare the 24 components and
show each one in their gallery. `check` verifies it with item L8: every name is declared by itself or an alias, and
each has a marked example. On that day L8 passed on all fifteen.

| Template | Components | Base components |
| --- | --- | --- |
| `vue` | 91 | 24, 9 of them through an alias |
| `react` | 90 | 24, 4 through an alias |
| `svelte` | 45 | 24, 9 through an alias |
| `angular` | 33 | 24, 3 through an alias |
| `solid` | 32 | 24, 3 through an alias |
| the ten native templates | 24 | 24, declared in `components.items` |

### Behaviour still short of this document

On 2026-12-05, every gap listed here was closed. That work also showed that some earlier entries were wrong: zgx's
tooltip already answered the keyboard, and gpui already had gpui-component's `Root`.

One limit remains, and it comes from a toolkit: Slint 1.19 has no "mixed" state for assistive technology, so a
mixed `checkbox` says "Mixed" as its value. The slint template's README says so.

On 2026-12-06, the first automatic tests of the four web templates found gaps that the hand checks had missed. All
are closed:
- **Every one.** No gallery showed a text area with a hint, an error or a disabled state, and react's and vue's
  showed no disabled text field. A text area now takes the same label, hint and error as a text field
  (`TextAreaField` in react, `multiline` in solid and angular; vue's `text-area` had them).
- **react, solid and angular.** The `destructive` button's text read at 4:1 on its pale ground in the light theme:
  it now leans toward the page's text there. Their gallery gained a vertical separator and a disabled menu item.
- **react.** Separators had no thickness: their classes waited for `data-horizontal` and `data-vertical`, and Base UI
  writes `data-orientation`. Toasts gained the warning look and an action (`notify(…, action)`).
- **vue.** `menu-select` (`select`) did not answer the keyboard at all: Enter, Space and the arrows now open it on
  the current choice, the arrows, Home, End and the first letters move, Escape closes it without a change and Tab
  leaves it. Its name now holds the value it shows. An empty `list` is a paragraph, no longer a list box without
  options. `switch-control` has a disabled state.
- **solid.** Kobalte named the dialogs' close buttons "Dismiss", in English, whatever their text: they now take
  their own words. The slider's thumb held a second, hidden slider (axe: nested controls). A vertical separator had
  no height, a text area no maximum height, and a tooltip stayed open on Escape when the focus came from another
  one. The gallery's list stopped telling which item was opened after the first.

**Contrast.** Every colour pair in the fifteen templates' `tokens` contracts reaches 4.5:1 (`tokens --check`,
2026-12-05).

### Not verified

- **Screen readers.** No template was tried with a real screen reader.
- **By eye.** egui and gpui were not looked at; dioxus's light theme and reduced motion were not checked by hand.
- **Linux and macOS.** Since 2026-12-06, CI generates and verifies on macOS every windowed template but flutter and
  winui, every profile, without opening a window; on Linux it does so for avalonia, pyside and the web pages. No
  window was looked at on macOS, and on Linux only gpui's.
- **Automatic tests.**
  - The native templates drive their interface in tests, gpui and avalonia included (Avalonia's headless
    platform).
  - vue, react, solid and angular drive their Components page in Chromium only (Playwright): not in Firefox nor
    Safari, nor in their desktop shells (Electron, Tauri). A native `<select>` (react, solid, angular) is checked for
    its name and its first letters only: its list is the browser's own.
  - svelte has no test runner: its components were checked by hand in a browser.
