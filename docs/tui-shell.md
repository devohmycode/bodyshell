# The shell of a terminal app

What the eight terminal templates (`ink`, `textual`, `ratatui`, `bubbletea`, `terminalgui`, `opentui`, `tview`,
`ftxui`) share: the same shell, the same keys, the same rules for the terminal, the same palette and the same settings. Each template builds it with its own library;
a person who knows one finds their way in the others.

Status: validated on 2026-12-04.

## Layout

From top to bottom:

- **Header** (one line): the app's mark and name, the page on screen, and on the right the state that matters at a
  glance (theme, language, colour depth on the Appearance page).
- **Navigation pane** (left, 20 columns at 80 columns wide, 26 at 120): the pages, the current one marked with `▸`
  and the accent colour. Ctrl+B folds and unfolds it; it folds by itself below 70 columns and comes back when the
  terminal widens again, unless the user folded it.
- **Content area** (the rest): the page, which scrolls when it is longer than the area.
- **Status bar** (one line): the keys that work where the focus is, so that nobody has to guess them.

Pages:

| Page | Content |
| --- | --- |
| Home | a welcome, two or three cards about what the template holds, the first steps |
| Components | the base components, live (module `gallery`; not in the `minimal` profile) |
| Appearance | theme, language, symbols, colour depth (shown), the settings file, "Restore the defaults" |
| About | name, version, runtime, settings file, licences |

## Keys

The keyboard does everything. Follow the [interaction rules](interactions.md) for focus, nested surfaces
and text equivalents. Mouse input is optional.

| Key | Action |
| --- | --- |
| ↑ ↓, or k j | move in a list or between settings |
| ← → | change the value of a setting (a choice, a slider) |
| Enter, Space | open the page, press the button, tick the box |
| Tab, Shift+Tab | move the focus between the pane and the content, then between the controls of the page |
| 1 … 9 | open the page with this number in the pane |
| Ctrl+B | fold or unfold the navigation pane |
| Esc | close the dialog or the help; otherwise go back to the pane |
| ? | the help: every key, in a dialog |
| q, Ctrl+C | quit (q only when no field has the focus) |

Mouse, where the terminal reports it: a click opens a page or presses a control, the wheel scrolls the content.

## Rules for the terminal

- **Resizing** redraws at once at the new size. Below 60 × 20 the app shows only "The terminal is too small
  (60 × 20 at least)" and comes back as soon as there is room.
- **Leaving** gives the terminal back as it was: main screen, cursor, line mode, colours, even after a crash (a
  panic, an unhandled exception), and on Ctrl+C.
- **`NO_COLOR`** (any value) turns every colour off; emphasis then uses bold, underline and reverse video.
- **Colour depth**: truecolor when `COLORTERM` is `truecolor` or `24bit`, or when `WT_SESSION` is set (Windows
  Terminal, which draws 24-bit colours but sets neither `COLORTERM` nor `TERM`); else 256 colours when `TERM` holds
  `256`; else the 16 colours of the terminal. The Appearance page names the variable the depth comes from. The
  palette below gives each colour its 256 and 16-colour fallback.
- **Symbols**: Unicode by default; the ASCII choice (a setting, or `BODYSHELL_ASCII=1`, or a terminal without
  UTF-8) draws boxes with `+ - |`, checks with `[x]`, radio buttons with `(*)`, the pointer with `>` and the ellipsis
  with `...`.
- **Language** defaults to "System". Read `LC_ALL`, `LC_MESSAGES`, then `LANG`, using the Windows user language
  when available if none is set. Use French for a French locale and English otherwise.

## Meaning without colour, mouse or animation

Every state reads the same in monochrome, in ASCII and with animation stopped. A colour adds to a cue; it is never
the only one.

| Role | Colour | Cue that stays |
| --- | --- | --- |
| Focus | `accent`; the selected row of the focused list `background` on `accent` | the pointer `▸` (`>`), reverse video on the selected row |
| Current page | `accent` | `▸` in the pane, the page's name in the header |
| Chosen value | `accent` | the mark of a checkbox or radio button (`[x]`, `(*)`), or the value's word |
| Hint, inactive item | `text-muted` | its place: the status bar, the line under a setting |
| Unavailable action | `text-muted` | the word `unavailable` and its reason |
| Done, valid | `success` | `✓` (`+`) and a word |
| Needs a look | `warning` | a word (`medium risk`) and the border of its card |
| Error, deleting | `danger` | `✗` (`x`), `Error:` and the message, `high risk` |

- **No transparency.** A dialog, the help or a list opens as an opaque box with a border, on `surface`. What is
  behind stays drawn and takes no key. Nothing depends on dimming or a shadow.
- **No animation needed.** A spinner, the `▍` of text still arriving and the seconds that count are extras beside a
  word: the spinner's label, `Thinking… 3 s`, the agent's state. The state changes at once and the frame follows;
  a frozen frame loses nothing.
- **No mouse needed.** Every click has its key; the mouse reaches nothing the keys cannot.

## At 80 × 24 and at 120 × 40

80 × 24 holds every path; 120 × 40 adds detail, never a step. A path is what a person does with the keys alone:
open a page by its number, Tab to a control, change it, Esc back to the pane; on the Agent page
([tui-agent.md](tui-agent.md)), send a message, answer the approval, follow the turn to its end. At 80 × 24, with
`NO_COLOR` and ASCII, each step shows where the focus is, the value or state as a word or mark, and the keys of the
focused part on the status bar, with nothing scrolling sideways.

The status bar keeps what matters most when it is short: the keys of what has the focus, `? help` and the way out
(`q quit`, or `Ctrl+C quit` in a field). `Ctrl+B pane` leaves first, then `Esc back`, then `Tab focus`; a key
that leaves the bar stays in the help. At 120 × 40 the bar has room for the way back again, the pane is 26 columns
wide, and lines cut at 80 columns (a tool call's summary, a line of a diff or of code) show whole.

## The action list

All eight terminal templates provide a searchable action list.
Try Ctrl+P with the navigation pane focused and again in the agent composer. The page and
app actions remain available while the first group changes with the focus. Search in the
current language and press Esc to continue editing the draft.

The terminal form of a context menu and of a command palette ([interaction rules](interactions.md), and the
[command catalogue](commands.md) for the shared actions). It adds a key; every key above keeps its meaning.

- **Opening.** Ctrl+P, from anywhere, a field included (Ctrl+P is no text). The help (`?`) names it on its last
  row. It opens as a dialog over the content and records what had the focus: its target.
- **Content.** A query line, then the actions, those of the focused control first, then the page's, then the app's
  (open a page, fold the pane, theme, language, help, quit). Each row: the action's label and, on the right, its
  key. An action that cannot run stays in the list, muted, with `unavailable`; the line under the list gives the
  target of the highlighted row and, when it cannot run, why.
- **Keys.** Typing filters (label and keywords, in the language on screen) and shows the count, or `No matches`.
  ↑ ↓ move, Enter runs the highlighted action on the recorded target, Esc closes. Both give the focus back to the
  target, or, when the action removed it, to the next item, the previous one, then the page.
- **A stale target.** When the target is gone or the action has become unavailable since opening, Enter runs
  nothing and the line says why.
- **Sizes.** At 80 × 24 the dialog shows eight rows and scrolls; at 120 × 40 it shows sixteen, the actions grouped
  under their scope (`This item`, `This page`, `App`).

## Settings

One `settings.toml` in the app's configuration folder: `%APPDATA%\<slug>` on Windows, `$XDG_CONFIG_HOME/<slug>` or
`~/.config/<slug>` on Linux, `~/Library/Application Support/<slug>` on macOS. `BODYSHELL_CONFIG_DIR` (renamed after
the app by create-bodyshell) points it at another folder, which tests use.

```toml
theme = "system"      # system, dark, light
language = "system"   # system, en, fr
symbols = "unicode"   # unicode, ascii
pane = true           # whether the navigation pane is unfolded
```

A missing or unreadable file gives the defaults; a value the app does not know is replaced by its default. The file
is written when a setting changes, beside itself first and then moved over, so that a crash never leaves half a file.

## Palette

Nine colours have the same names in all eight templates. "System" uses the terminal's background when the
library can query it. If that fails, `terminalgui` and `opentui` consult `COLORFGBG`, while `bubbletea` falls
back to dark. The other five read `COLORFGBG` directly. Without a usable value, use dark.

| Name | Role | Light | 256 | Dark | 256 | 16 colours |
| --- | --- | --- | --- | --- | --- | --- |
| `background` | the app's background | `#f4f5f7` | 255 | `#1c1f25` | 234 | the terminal's own |
| `surface` | cards, dialogs, the selected row of an inactive list | `#ffffff` | 231 | `#252930` | 235 | the terminal's own |
| `text` | text | `#1f2329` | 235 | `#d5d7db` | 188 | the terminal's own |
| `text-muted` | hints, the status bar, inactive tabs | `#5b636e` | 241 | `#9aa1ab` | 247 | bright black |
| `accent` | the current page, focus, selection, links | `#2f6a85` | 24 | `#79b4cf` | 110 | cyan |
| `success` | done, valid | `#1d7350` | 23 | `#5fc49a` | 78 | green |
| `warning` | needs a look | `#8a5a00` | 94 | `#e2b552` | 179 | yellow |
| `danger` | errors, deleting | `#b02e26` | 124 | `#ee8077` | 210 | red |
| `border` | borders and rules | `#c9cdd4` | 252 | `#3b4049` | 238 | bright black |

The selected row of the focused list is `background` on `accent`. Text contrasts (WCAG), all above 4.5:1:

| Text on | Light | Dark |
| --- | --- | --- |
| `text` on `background` | 14.5:1 | 11.5:1 |
| `text` on `surface` | 15.8:1 | 10.1:1 |
| `text-muted` on `background` | 5.6:1 | 6.3:1 |
| `text-muted` on `surface` | 6.1:1 | 5.6:1 |
| `accent` on `background` | 5.5:1 | 7.3:1 |
| `accent` on `surface` | 6.0:1 | 6.4:1 |
| `success` on `background` | 5.3:1 | 7.7:1 |
| `warning` on `background` | 5.4:1 | 8.6:1 |
| `danger` on `background` | 5.9:1 | 6.3:1 |
| `background` on `accent` (selected row) | 5.5:1 | 7.3:1 |

In 16 colours the app keeps the terminal's own background and text, so that they always contrast; the selected
row is then shown in reverse video.

## Base components

The same nine in each template, on the Components page (module `gallery`), each usable with the keyboard and
covered by a rendering test: a selectable list, a table, a text field, a checkbox, tabs, a dialog (with a
confirmation), a progress bar, a spinner and a notification (a toast that goes away by itself).

## The shell at 80 × 24

```text
 B Bodyshell  ›  Home                                            dark · English
┌─ Pages ──────────┐┌──────────────────────────────────────────────────────────┐
│                  ││                                                          │
│ ▸ Home           ││ Welcome to Bodyshell                                     │
│   Components     ││                                                          │
│   Appearance     ││ A terminal starting point: a header, a navigation pane,  │
│   About          ││ a status bar with the shortcuts, themes and languages.   │
│                  ││                                                          │
│                  ││ ┌ App shell ──────────────┐ ┌ Adjustable theme ───────┐  │
│                  ││ │ Header, pane, status    │ │ Light or dark, colour   │  │
│                  ││ │ bar, three pages.       │ │ fallbacks, English and  │  │
│                  ││ └─────────────────────────┘ │ French.                 │  │
│                  ││                             └─────────────────────────┘  │
│                  ││                                                          │
│                  ││ Getting started                                          │
│                  ││   1. Rename the app (README, "Renaming the app").        │
│                  ││   2. Add your pages next to the three of the template.   │
│                  ││                                                          │
│                  ││                                                          │
│                  ││                                                          │
│                  ││                                                          │
│                  ││                                                          │
└──────────────────┘└──────────────────────────────────────────────────────────┘
 ↑↓ move  Enter open  Tab focus  Ctrl+B pane  ? help  q quit
```

## The shell at 120 × 40, on the Appearance page

```text
 B Bodyshell  ›  Appearance                                                                  dark · English · truecolor
┌─ Pages ────────────────┐┌────────────────────────────────────────────────────────────────────────────────────────────┐
│                        ││                                                                                            │
│   Home                 ││ Appearance                                                                                 │
│   Components           ││                                                                                            │
│ ▸ Appearance           ││ Theme                        ( ) System   (•) Dark   ( ) Light                             │
│   About                ││   Light or dark colours; System follows the terminal's own background.                     │
│                        ││                                                                                            │
│                        ││ Language                     [ English              ▾ ]                                    │
│                        ││   System follows the language of the device (LANG). Texts change at once.                  │
│                        ││                                                                                            │
│                        ││ Symbols                      (•) Unicode  ( ) ASCII                                        │
│                        ││   ASCII draws boxes with + - | and checks with [x], for terminals without Unicode.         │
│                        ││                                                                                            │
│                        ││ Colours                      truecolor (from COLORTERM)                                    │
│                        ││   NO_COLOR turns colours off; a 256- or 16-colour terminal gets the nearest colours.       │
│                        ││                                                                                            │
│                        ││ ─────────────────────────────────────────────────────────────────────────────────────      │
│                        ││ Settings file                ~/.config/bodyshell/settings.toml                             │
│                        ││   BODYSHELL_CONFIG_DIR points the app at another folder.                                   │
│                        ││                                                                                            │
│                        ││ [ Restore the defaults ]                                                                   │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
│                        ││                                                                                            │
└────────────────────────┘└────────────────────────────────────────────────────────────────────────────────────────────┘
 ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+B pane  ? help  q quit
```
