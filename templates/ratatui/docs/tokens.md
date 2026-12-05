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
| `background` | The app's background | `#f4f5f7` (`hex(0xF4F5F7)`) | `#1c1f25` (`hex(0x1C1F25)`) |
| `surface` | Cards, dialogs, the selected row of an inactive list | `#ffffff` (`hex(0xFFFFFF)`) | `#252930` (`hex(0x252930)`) |
| `text` | Text | `#1f2329` (`hex(0x1F2329)`) | `#d5d7db` (`hex(0xD5D7DB)`) |
| `text_muted` | Hints, the status bar, inactive tabs | `#5b636e` (`hex(0x5B636E)`) | `#9aa1ab` (`hex(0x9AA1AB)`) |
| `accent` | The current page, focus, selection, links | `#2f6a85` (`hex(0x2F6A85)`) | `#79b4cf` (`hex(0x79B4CF)`) |
| `success` | Done, valid | `#1d7350` (`hex(0x1D7350)`) | `#5fc49a` (`hex(0x5FC49A)`) |
| `warning` | Needs a look | `#8a5a00` (`hex(0x8A5A00)`) | `#e2b552` (`hex(0xE2B552)`) |
| `danger` | Errors, deleting | `#b02e26` (`hex(0xB02E26)`) | `#ee8077` (`hex(0xEE8077)`) |
| `border` | Borders and rules | `#c9cdd4` (`hex(0xC9CDD4)`) | `#3b4049` (`hex(0x3B4049)`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `text` | `background` | 14.47:1 | 11.46:1 |
| `text` | `surface` | 15.78:1 | 10.13:1 |
| `text_muted` | `background` | 5.57:1 | 6.34:1 |
| `text_muted` | `surface` | 6.08:1 | 5.6:1 |
| `accent` | `background` | 5.47:1 | 7.27:1 |
| `accent` | `surface` | 5.96:1 | 6.43:1 |
| `success` | `background` | 5.32:1 | 7.74:1 |
| `warning` | `background` | 5.43:1 | 8.62:1 |
| `danger` | `background` | 5.9:1 | 6.28:1 |
| `background` | `accent` | 5.47:1 | 7.27:1 |
