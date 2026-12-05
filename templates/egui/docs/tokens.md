# Design tokens

The colours of this app, in light and in dark, as `src/theme.rs` sets them. Change them there; `tokens.json`
holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again
and checks the pairs below: a text below 3:1 on what it stands on fails, below 4.5:1 it warns.

## Common names

The names all the templates share, and the token each one is here.

| Name | Token |
| --- | --- |
| background | `background` |
| surface | `surface` |
| text | `text` |
| text-muted | `text_muted` |
| accent | `accent` |
| success | `success` |
| warning | `warning` |
| danger | `danger` |
| border | `border` |

## Tokens

As `src/theme.rs` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `background` | The window: title bar and navigation pane | `#f3f3f3` (`hex(0xF3F3F3)`) | `#202020` (`hex(0x202020)`) |
| `content` | The sheet a page lies on | `#fafafa` (`hex(0xFAFAFA)`) | `#272727` (`hex(0x272727)`) |
| `surface` | Cards, menus, tooltips, the dialog | `#ffffff` (`hex(0xFFFFFF)`) | `#2e2e2e` (`hex(0x2E2E2E)`) |
| `field` | Text fields | `#ffffff` (`hex(0xFFFFFF)`) | `#1f1f1f` (`hex(0x1F1F1F)`) |
| `control` | Buttons at rest | `#f0f0f0` (`hex(0xF0F0F0)`) | `#3a3a3a` (`hex(0x3A3A3A)`) |
| `control_hover` | A button or a row under the pointer | `#e5e5e5` (`hex(0xE5E5E5)`) | `#444444` (`hex(0x444444)`) |
| `control_pressed` | A button or a row being pressed | `#d8d8d8` (`hex(0xD8D8D8)`) | `#4e4e4e` (`hex(0x4E4E4E)`) |
| `track` | Check boxes and radio buttons, the slider's rail, the progress bar's track, the switch when off | `#e3e3e3` (`hex(0xE3E3E3)`) | `#474747` (`hex(0x474747)`) |
| `border` | Outlines of cards, separators | `#e2e2e2` (`hex(0xE2E2E2)`) | `#3d3d3d` (`hex(0x3D3D3D)`) |
| `control_border` | Outlines of buttons, fields, check boxes | `#bdbdbd` (`hex(0xBDBDBD)`) | `#5c5c5c` (`hex(0x5C5C5C)`) |
| `text` | Text | `#1b1b1b` (`hex(0x1B1B1B)`) | `#f3f3f3` (`hex(0xF3F3F3)`) |
| `text_muted` | Secondary text, hints | `#5d5d5d` (`hex(0x5D5D5D)`) | `#c2c2c2` (`hex(0xC2C2C2)`) |
| `accent` | The accent when none is chosen: main buttons, selection, links (the Appearance page can replace it) | `#005fb8` (`hex(0x005FB8)`) | `#60cdff` (`hex(0x60CDFF)`) |
| `success` | Done, valid | `#0f7b0f` (`hex(0x0F7B0F)`) | `#6ccb5f` (`hex(0x6CCB5F)`) |
| `warning` | Needs a look | `#8a5300` (`hex(0x8A5300)`) | `#fce100` (`hex(0xFCE100)`) |
| `danger` | Errors, actions that cannot be undone | `#c42b1c` (`hex(0xC42B1C)`) | `#ff99a4` (`hex(0xFF99A4)`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `text` | `background` | 15.52:1 | 14.68:1 |
| `text` | `content` | 16.5:1 | 13.46:1 |
| `text` | `surface` | 17.22:1 | 12.24:1 |
| `text` | `field` | 17.22:1 | 14.85:1 |
| `text` | `control` | 15.11:1 | 10.25:1 |
| `text` | `control_hover` | 13.67:1 | 8.78:1 |
| `text` | `control_pressed` | 12.08:1 | 7.5:1 |
| `text_muted` | `background` | 5.93:1 | 9.15:1 |
| `text_muted` | `content` | 6.31:1 | 8.39:1 |
| `text_muted` | `surface` | 6.58:1 | 7.62:1 |
| `accent` | `background` | 5.68:1 | 9.06:1 |
| `accent` | `content` | 6.04:1 | 8.3:1 |
| `accent` | `surface` | 6.31:1 | 7.55:1 |
| `success` | `content` | 5.21:1 | 7.36:1 |
| `success` | `surface` | 5.44:1 | 6.69:1 |
| `warning` | `content` | 6.06:1 | 11.32:1 |
| `warning` | `surface` | 6.33:1 | 10.29:1 |
| `danger` | `content` | 5.42:1 | 7.36:1 |
| `danger` | `surface` | 5.66:1 | 6.69:1 |
