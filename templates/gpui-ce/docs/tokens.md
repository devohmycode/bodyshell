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
| `window_bg` | The window's glass, laid on the material | `#e3f0efb8` (`hex8(0xE3F0EFB8)`) | `#07262ac7` (`hex8(0x07262AC7)`) |
| `window_opaque` | The window when nothing shows through | `#e8f2f1` (`hex(0xE8F2F1)`) | `#0a2226` (`hex(0x0A2226)`) |
| `titlebar_bg` | Title bar | `#e3f0ef00` (`hexa(0xE3F0EF, 0.0)`) | `#07262a00` (`hexa(0x07262A, 0.0)`) |
| `sidebar_bg` | Navigation pane | `#e3f0ef00` (`hexa(0xE3F0EF, 0.0)`) | `#07262a00` (`hexa(0x07262A, 0.0)`) |
| `content_bg` | The page's background | `#e3f0ef00` (`hexa(0xE3F0EF, 0.0)`) | `#07262a00` (`hexa(0x07262A, 0.0)`) |
| `card_bg` | Opaque background of menus and the dialog, frosted glass off | `#f4faf9` (`hex(0xF4FAF9)`) | `#0f2e32` (`hex(0x0F2E32)`) |
| `bar_bg` | Bars | `#f4faf900` (`hexa(0xF4FAF9, 0.0)`) | `#0f2e3200` (`hexa(0x0F2E32, 0.0)`) |
| `tile_bg` | Cards resting on the page | `#ffffff8c` (`hex8(0xFFFFFF8C)`) | `#96e1e612` (`hex8(0x96E1E612)`) |
| `tile_hover` | A card under the pointer | `#ffffffc7` (`hex8(0xFFFFFFC7)`) | `#96e1e61f` (`hex8(0x96E1E61F)`) |
| `border` | Edges | `#0a3c4224` (`hex8(0x0A3C4224)`) | `#a0ebf024` (`hex8(0xA0EBF024)`) |
| `divider` | Separators | `#0a3c4216` (`hex8(0x0A3C4216)`) | `#a0ebf014` (`hex8(0xA0EBF014)`) |
| `text` | Main text | `#0e2a2d` (`hex(0x0E2A2D)`) | `#e3f2f1` (`hex(0xE3F2F1)`) |
| `text_secondary` | Secondary text | `#0e2a2dad` (`hexa(0x0E2A2D, 0.68)`) | `#e3f2f1a3` (`hexa(0xE3F2F1, 0.64)`) |
| `text_tertiary` | Hints and disabled text | `#0e2a2d7a` (`hexa(0x0E2A2D, 0.48)`) | `#e3f2f170` (`hexa(0xE3F2F1, 0.44)`) |
| `hover` | Hover | `#0a3c420d` (`hex8(0x0A3C420D)`) | `#a0ebf012` (`hex8(0xA0EBF012)`) |
| `pressed` | Press | `#0a3c4217` (`hex8(0x0A3C4217)`) | `#a0ebf01f` (`hex8(0xA0EBF01F)`) |
| `selection` | Chosen row | `#ffffffb8` (`hex8(0xFFFFFFB8)`) |  |
| `tab_active` | The open tab | `#0a3c421a` (`hex8(0x0A3C421A)`) | `#a0ebf01f` (`hex8(0xA0EBF01F)`) |
| `danger` | Errors | `#b9412f` (`hex(0xB9412F)`) | `#ff8f7a` (`hex(0xFF8F7A)`) |
| `info` | Information | `#1c6fb8` (`hex(0x1C6FB8)`) | `#6cc3f0` (`hex(0x6CC3F0)`) |
| `success` | What went well | `#1f7a4d` (`hex(0x1F7A4D)`) | `#6fd39b` (`hex(0x6FD39B)`) |
| `warning` | What needs care | `#8f5b00` (`hex(0x8F5B00)`) | `#f2c14e` (`hex(0xF2C14E)`) |
| `secondary_bg` | Standard button | `#0a3c420f` (`hex8(0x0A3C420F)`) | `#96e1e61a` (`hex8(0x96E1E61A)`) |
| `secondary_hover` | A standard button under the pointer | `#0a3c421a` (`hex8(0x0A3C421A)`) | `#96e1e626` (`hex8(0x96E1E626)`) |
| `destructive_bg` | Button of an action that cannot be undone | `#b9412f` (`hex(0xB9412F)`) | `#c9483a` (`hex(0xC9483A)`) |
| `field_bg` | Fields and lists | `#ffffff99` (`hex8(0xFFFFFF99)`) | `#02141752` (`hex8(0x02141752)`) |
| `field_edge` | Edge of fields and lists | `#0a3c4224` (`hex8(0x0A3C4224)`) | `#a0ebf01f` (`hex8(0xA0EBF01F)`) |
| `switch_track` | An off switch's track, a slider's rail | `#0a3c421f` (`hex8(0x0A3C421F)`) | `#a0ebf029` (`hex8(0xA0EBF029)`) |
| `menu_tint` | The menus' glass | `#eef7f68c` (`hex8(0xEEF7F68C)`) | `#0a2b2f40` (`hex8(0x0A2B2F40)`) |
| `island_tint` | The islands' glass | `#eef7f699` (`hex8(0xEEF7F699)`) | `#0c3135bf` (`hex8(0x0C3135BF)`) |
| `scrim` | The veil under the dialog | `#06262a33` (`hex8(0x06262A33)`) | `#01101266` (`hex8(0x01101266)`) |
| `shadow` | Panels' shadow | `#06262a29` (`hex8(0x06262A29)`) | `#000a0c66` (`hex8(0x000A0C66)`) |
| `island_shadow` | Islands' shadow | `#06262a1f` (`hex8(0x06262A1F)`) | `#000a0c66` (`hex8(0x000A0C66)`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `text` | `window_bg` | 13.04:1 | 13.94:1 |
| `text` | `card_bg` | 14.33:1 | 12.52:1 |
| `text` | `tile_bg` | 14.27:1 | 12.22:1 |
| `text` | `field_bg` | 14.36:1 | 15.04:1 |
| `text_secondary` | `window_bg` | 5:1 | 6.46:1 |
| `text_secondary` | `card_bg` | 5.23:1 | 6.02:1 |
| `danger` | `card_bg` | 5.15:1 | 6.49:1 |
| `info` | `card_bg` | 4.95:1 | 7.34:1 |
| `success` | `card_bg` | 5.04:1 | 7.87:1 |
| `warning` | `card_bg` | 5.43:1 | 8.59:1 |
