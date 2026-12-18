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
| `window_bg` | The window's glass, laid on the material | `#f2f2f4b8` (`hex8(0xF2F2F4B8)`) | `#141416c7` (`hex8(0x141416C7)`) |
| `window_opaque` | The window when nothing shows through | `#f3f3f5` (`hex(0xF3F3F5)`) | `#161618` (`hex(0x161618)`) |
| `titlebar_bg` | Title bar | `#f2f2f400` (`hexa(0xF2F2F4, 0.0)`) | `#14141600` (`hexa(0x141416, 0.0)`) |
| `sidebar_bg` | Navigation pane | `#f2f2f400` (`hexa(0xF2F2F4, 0.0)`) | `#14141600` (`hexa(0x141416, 0.0)`) |
| `content_bg` | The page's background | `#f2f2f400` (`hexa(0xF2F2F4, 0.0)`) | `#14141600` (`hexa(0x141416, 0.0)`) |
| `card_bg` | Opaque background of menus and the dialog, frosted glass off | `#fafafb` (`hex(0xFAFAFB)`) | `#1e1e21` (`hex(0x1E1E21)`) |
| `bar_bg` | Bars | `#fafafb00` (`hexa(0xFAFAFB, 0.0)`) | `#1e1e2100` (`hexa(0x1E1E21, 0.0)`) |
| `tile_bg` | Cards resting on the page | `#ffffff8c` (`hex8(0xFFFFFF8C)`) | `#ffffff0f` (`hex8(0xFFFFFF0F)`) |
| `tile_hover` | A card under the pointer | `#ffffffc7` (`hex8(0xFFFFFFC7)`) | `#ffffff1a` (`hex8(0xFFFFFF1A)`) |
| `border` | Edges | `#0000001f` (`hex8(0x0000001F)`) | `#ffffff1f` (`hex8(0xFFFFFF1F)`) |
| `divider` | Separators | `#00000014` (`hex8(0x00000014)`) | `#ffffff12` (`hex8(0xFFFFFF12)`) |
| `text` | Main text | `#1b1b1f` (`hex(0x1B1B1F)`) | `#ededef` (`hex(0xEDEDEF)`) |
| `text_secondary` | Secondary text | `#1b1b1fad` (`hexa(0x1B1B1F, 0.68)`) | `#ededefa3` (`hexa(0xEDEDEF, 0.64)`) |
| `text_tertiary` | Hints and disabled text | `#1b1b1f7a` (`hexa(0x1B1B1F, 0.48)`) | `#ededef70` (`hexa(0xEDEDEF, 0.44)`) |
| `hover` | Hover | `#0000000d` (`hex8(0x0000000D)`) | `#ffffff0f` (`hex8(0xFFFFFF0F)`) |
| `pressed` | Press | `#00000017` (`hex8(0x00000017)`) | `#ffffff1a` (`hex8(0xFFFFFF1A)`) |
| `tab_active` | The open tab | `#0000001a` (`hex8(0x0000001A)`) | `#ffffff1a` (`hex8(0xFFFFFF1A)`) |
| `danger` | Errors | `#b9412f` (`hex(0xB9412F)`) | `#ff8f7a` (`hex(0xFF8F7A)`) |
| `info` | Information | `#1c6fb8` (`hex(0x1C6FB8)`) | `#6cc3f0` (`hex(0x6CC3F0)`) |
| `success` | What went well | `#1f7a4d` (`hex(0x1F7A4D)`) | `#6fd39b` (`hex(0x6FD39B)`) |
| `warning` | What needs care | `#8f5b00` (`hex(0x8F5B00)`) | `#f2c14e` (`hex(0xF2C14E)`) |
| `secondary_bg` | Standard button | `#0000000f` (`hex8(0x0000000F)`) | `#ffffff14` (`hex8(0xFFFFFF14)`) |
| `secondary_hover` | A standard button under the pointer | `#0000001a` (`hex8(0x0000001A)`) | `#ffffff21` (`hex8(0xFFFFFF21)`) |
| `destructive_bg` | Button of an action that cannot be undone | `#b9412f` (`hex(0xB9412F)`) | `#c9483a` (`hex(0xC9483A)`) |
| `field_bg` | Fields and lists | `#ffffff99` (`hex8(0xFFFFFF99)`) | `#00000052` (`hex8(0x00000052)`) |
| `field_edge` | Edge of fields and lists | `#00000024` (`hex8(0x00000024)`) | `#ffffff1a` (`hex8(0xFFFFFF1A)`) |
| `switch_track` | An off switch's track, a slider's rail | `#0000001f` (`hex8(0x0000001F)`) | `#ffffff24` (`hex8(0xFFFFFF24)`) |
| `menu_tint` | The menus' glass | `#f7f7f88c` (`hex8(0xF7F7F88C)`) | `#1c1c1f40` (`hex8(0x1C1C1F40)`) |
| `island_tint` | The islands' glass | `#f7f7f899` (`hex8(0xF7F7F899)`) | `#1e1e21bf` (`hex8(0x1E1E21BF)`) |
| `scrim` | The veil under the dialog | `#00000033` (`hex8(0x00000033)`) | `#00000066` (`hex8(0x00000066)`) |
| `shadow` | Panels' shadow | `#00000029` (`hex8(0x00000029)`) | `#00000066` (`hex8(0x00000066)`) |
| `island_shadow` | Islands' shadow | `#0000001f` (`hex8(0x0000001F)`) | `#00000066` (`hex8(0x00000066)`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `text` | `window_bg` | 15.39:1 | 15.68:1 |
| `text` | `card_bg` | 16.46:1 | 14.22:1 |
| `text` | `tile_bg` | 16.4:1 | 13.3:1 |
| `text` | `field_bg` | 16.49:1 | 16.39:1 |
| `text_secondary` | `window_bg` | 5.63:1 | 6.94:1 |
| `text_secondary` | `card_bg` | 5.8:1 | 6.56:1 |
| `danger` | `card_bg` | 5.22:1 | 7.49:1 |
| `info` | `card_bg` | 5.01:1 | 8.47:1 |
| `success` | `card_bg` | 5.1:1 | 9.08:1 |
| `warning` | `card_bg` | 5.49:1 | 9.91:1 |
