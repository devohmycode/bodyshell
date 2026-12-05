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

The keyboard does everything; the mouse is a bonus.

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
- **Language**: English by default; "System" reads `LC_ALL`, `LC_MESSAGES` then `LANG` (and the user's language on
  Windows), and falls back on English when it is not French.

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

Nine colours, named the same in the eight templates. "System" picks the dark or the light theme from the terminal's
background where the library can tell, else dark.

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
