# Design tokens

The colours of this app, in light and in dark, as `src/theme.rs` sets them. Change them there; `tokens.json`
holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again
and checks the pairs below: a text below 3:1 on what it stands on fails, below 4.5:1 it warns.

## Common names

The names all the templates share, and the token each one is here.

| Name | Token |
| --- | --- |
| background | `window_bg` |
| surface | `card_bg` |
| text | `text` |
| text-muted | `text_secondary` |
| danger | `danger` |
| border | `border` |

## Tokens

As `src/theme.rs` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `window_bg` | Window background, laid over the material | `#f3f3f34d` (`hexa(0xF3F3F3, 0.30)`) | `#20202066` (`hexa(0x202020, 0.40)`) |
| `content_bg` | Content sheet | `#ffffff80` (`hexa(0xFFFFFF, 0.50)`) | `#3a3a3a4d` (`hexa(0x3A3A3A, 0.30)`) |
| `card_bg` | Opaque surfaces: the dialog | `#f9f9f9` (`hex(0xF9F9F9)`) | `#2c2c2c` (`hex(0x2C2C2C)`) |
| `tile_bg` | Cards laid on the content | `#ffffffb3` (`hexa(0xFFFFFF, 0.70)`) | `#ffffff0d` (`hexa(0xFFFFFF, 0.05)`) |
| `tile_hover` | A card under the pointer | `#f9f9f980` (`hexa(0xF9F9F9, 0.50)`) | `#ffffff14` (`hexa(0xFFFFFF, 0.08)`) |
| `control_bg` | Buttons and fields at rest | `#ffffffb3` (`hexa(0xFFFFFF, 0.70)`) | `#ffffff0f` (`hexa(0xFFFFFF, 0.06)`) |
| `control_hover` | Buttons and fields under the pointer | `#f9f9f980` (`hexa(0xF9F9F9, 0.50)`) | `#ffffff14` (`hexa(0xFFFFFF, 0.08)`) |
| `control_strong` | Outlines of checkboxes, radio buttons and switches, the slider's track | `#00000073` (`hexa(0x000000, 0.45)`) | `#ffffff8c` (`hexa(0xFFFFFF, 0.55)`) |
| `border` | Outlines | `#0000001a` (`hexa(0x000000, 0.10)`) | `#ffffff14` (`hexa(0xFFFFFF, 0.08)`) |
| `divider` | Separators | `#00000012` (`hexa(0x000000, 0.07)`) | `#ffffff12` (`hexa(0xFFFFFF, 0.07)`) |
| `text` | Main text | `#000000e6` (`hexa(0x000000, 0.90)`) | `#ffffff` (`hex(0xFFFFFF)`) |
| `text_secondary` | Secondary text | `#0000009e` (`hexa(0x000000, 0.62)`) | `#ffffffc9` (`hexa(0xFFFFFF, 0.79)`) |
| `text_tertiary` | Hints and disabled text | `#00000073` (`hexa(0x000000, 0.45)`) | `#ffffff8a` (`hexa(0xFFFFFF, 0.54)`) |
| `accent_text` | Text laid on the accent | `#ffffff` (`hex(0xFFFFFF)`) | `#000000` (`hex(0x000000)`) |
| `hover` | Hover: navigation rows, subtle buttons | `#0000000a` (`hexa(0x000000, 0.04)`) | `#ffffff0f` (`hexa(0xFFFFFF, 0.06)`) |
| `pressed` | Press | `#00000012` (`hexa(0x000000, 0.07)`) | `#ffffff1a` (`hexa(0xFFFFFF, 0.10)`) |
| `selection` | Selected row | `#0000000f` (`hexa(0x000000, 0.06)`) | `#ffffff14` (`hexa(0xFFFFFF, 0.08)`) |
| `danger` | Errors, actions that cannot be undone | `#c42b1c` (`hex(0xC42B1C)`) | `#ff99a4` (`hex(0xFF99A4)`) |
| `success` | Success: its icon, the success badge | `#0f7b0f` (`hex(0x0F7B0F)`) | `#6ccb5f` (`hex(0x6CCB5F)`) |
| `warning` | Warning: its icon, the warning badge | `#9d5d00` (`hex(0x9D5D00)`) | `#fce100` (`hex(0xFCE100)`) |
| `info_bg` | Behind an information alert | `#f6f6f6` (`hex(0xF6F6F6)`) | `#2e2e2e` (`hex(0x2E2E2E)`) |
| `success_bg` | Behind a success alert | `#dff6dd` (`hex(0xDFF6DD)`) | `#393d1b` (`hex(0x393D1B)`) |
| `warning_bg` | Behind a warning alert | `#fff4ce` (`hex(0xFFF4CE)`) | `#433519` (`hex(0x433519)`) |
| `danger_bg` | Behind an error alert | `#fde7e9` (`hex(0xFDE7E9)`) | `#442726` (`hex(0x442726)`) |
| `overlay` | Behind a dialog | `#0000004d` (`hexa(0x000000, 0.30)`) | `#00000080` (`hexa(0x000000, 0.50)`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `text` | `window_bg` | 15.96:1 | 16.29:1 |
| `text` | `content_bg` | 16.72:1 | 14.78:1 |
| `text` | `card_bg` | 16.72:1 | 13.97:1 |
| `text` | `tile_bg` | 17.03:1 | 14.13:1 |
| `text_secondary` | `window_bg` | 5.99:1 | 10.58:1 |
| `text_secondary` | `card_bg` | 6.1:1 | 9.3:1 |
| `text_secondary` | `tile_bg` | 6.14:1 | 9.39:1 |
| `danger` | `card_bg` | 5.38:1 | 6.88:1 |
| `text` | `info_bg` | 16.33:1 | 13.58:1 |
| `text` | `success_bg` | 15.53:1 | 11.31:1 |
| `text` | `warning_bg` | 16.08:1 | 11.92:1 |
| `text` | `danger_bg` | 15.1:1 | 13.43:1 |
| `accent_text` | `success` | 5.44:1 | 10.35:1 |
| `accent_text` | `warning` | 5.25:1 | 15.91:1 |
| `accent_text` | `danger` | 5.66:1 | 10.34:1 |
