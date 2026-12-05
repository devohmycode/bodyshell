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
| `titlebar_bg` | Title bar | `#ebebeb00` (`hexa(0xEBEBEB, 0.0)`) | `#1c1c1c00` (`hexa(0x1C1C1C, 0.0)`) |
| `sidebar_bg` | Navigation pane | `#ffffff00` (`hexa(0xFFFFFF, 0.0)`) | `#00000000` (`hexa(0x000000, 0.0)`) |
| `content_bg` | Content sheet | `#ffffff80` (`hexa(0xFFFFFF, 0.50)`) | `#14141473` (`hexa(0x141414, 0.45)`) |
| `card_bg` | Opaque surfaces: menus, dialog | `#f9f9f9` (`hex(0xF9F9F9)`) | `#2c2c2c` (`hex(0x2C2C2C)`) |
| `bar_bg` | Bars | `#f9f9f900` (`hexa(0xF9F9F9, 0.0)`) | `#2c2c2c00` (`hexa(0x2C2C2C, 0.0)`) |
| `tile_bg` | Cards laid on the content | `#ffffffb3` (`hexa(0xFFFFFF, 0.70)`) | `#ffffff0d` (`hexa(0xFFFFFF, 0.0512)`) |
| `tile_hover` | A card under the pointer | `#f9f9f980` (`hexa(0xF9F9F9, 0.50)`) | `#ffffff15` (`hexa(0xFFFFFF, 0.0837)`) |
| `border` | Outlines | `#00000012` (`hexa(0x000000, 0.07)`) | `#ffffff14` (`hexa(0xFFFFFF, 0.08)`) |
| `divider` | Separators | `#00000012` (`hexa(0x000000, 0.07)`) | `#ffffff12` (`hexa(0xFFFFFF, 0.07)`) |
| `text` | Main text | `#000000e6` (`hexa(0x000000, 0.90)`) | `#fffffff0` (`hexa(0xFFFFFF, 0.94)`) |
| `text_secondary` | Secondary text | `#0000009e` (`hexa(0x000000, 0.62)`) | `#ffffffb3` (`hexa(0xFFFFFF, 0.70)`) |
| `text_tertiary` | Hints and disabled text | `#00000073` (`hexa(0x000000, 0.45)`) | `#ffffff75` (`hexa(0xFFFFFF, 0.46)`) |
| `accent_text` | Text laid on the accent | `#ffffff` (`hex(0xFFFFFF)`) | `#000000e6` (`hexa(0x000000, 0.90)`) |
| `hover` | Hover | `#0000000a` (`hexa(0x000000, 0.04)`) | `#ffffff0f` (`hexa(0xFFFFFF, 0.06)`) |
| `pressed` | Press, background of setting cards | `#00000012` (`hexa(0x000000, 0.07)`) | `#ffffff1a` (`hexa(0xFFFFFF, 0.10)`) |
| `selection` | Selected row | `#0000000f` (`hexa(0x000000, 0.06)`) | `#ffffff16` (`hexa(0xFFFFFF, 0.085)`) |
| `tab_active` | The open tab | `#ffffffb3` (`hexa(0xFFFFFF, 0.70)`) | `#ffffff0f` (`hexa(0xFFFFFF, 0.06)`) |
| `danger` | Errors, actions that cannot be undone | `#c42b1c` (`hex(0xC42B1C)`) | `#ff99a4` (`hex(0xFF99A4)`) |
| `success` | Something that went well: a toast, an alert, a badge | `#0f7b0f` (`hex(0x0F7B0F)`) | `#6ccb5f` (`hex(0x6CCB5F)`) |
| `warning` | Something to look at before going on: a toast, an alert, a badge | `#9d5d00` (`hex(0x9D5D00)`) | `#fce100` (`hex(0xFCE100)`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `text` | `window_bg` | 15.96:1 | 14.51:1 |
| `text` | `card_bg` | 16.72:1 | 12.51:1 |
| `text` | `tile_bg` | 17.03:1 | 12.61:1 |
| `text_secondary` | `window_bg` | 5.99:1 | 8.59:1 |
| `text_secondary` | `card_bg` | 6.1:1 | 7.65:1 |
| `danger` | `card_bg` | 5.38:1 | 6.88:1 |
| `success` | `card_bg` | 5.17:1 | 6.88:1 |
| `warning` | `card_bg` | 4.99:1 | 10.58:1 |
