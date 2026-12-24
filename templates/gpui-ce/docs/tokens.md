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
| `border` | Edges, and the groove of a slider, a progress bar or a gauge | `#0000001f` (`hex8(0x0000001F)`) | `#ffffff1f` (`hex8(0xFFFFFF1F)`) |
| `divider` | Separators | `#00000014` (`hex8(0x00000014)`) | `#ffffff12` (`hex8(0xFFFFFF12)`) |
| `text` | Main text | `#1b1b1f` (`hex(0x1B1B1F)`) | `#ededef` (`hex(0xEDEDEF)`) |
| `text_secondary` | Secondary text | `#1b1b1fbd` (`hexa(0x1B1B1F, 0.74)`) | `#ededefad` (`hexa(0xEDEDEF, 0.68)`) |
| `text_tertiary` | Titles of groups, hints and disabled text | `#1b1b1f9e` (`hexa(0x1B1B1F, 0.62)`) | `#ededef8a` (`hexa(0xEDEDEF, 0.54)`) |
| `hover` | Hover | `#0000000d` (`hex8(0x0000000D)`) | `#ffffff0f` (`hex8(0xFFFFFF0F)`) |
| `pressed` | Press | `#00000017` (`hex8(0x00000017)`) | `#ffffff1a` (`hex8(0xFFFFFF1A)`) |
| `tab_active` | The open tab | `#0000001a` (`hex8(0x0000001A)`) | `#ffffff1a` (`hex8(0xFFFFFF1A)`) |
| `danger` | Errors | `#a63a2a` (`hex(0xA63A2A)`) | `#ff8f7a` (`hex(0xFF8F7A)`) |
| `info` | Information | `#1a619f` (`hex(0x1A619F)`) | `#6cc3f0` (`hex(0x6CC3F0)`) |
| `success` | What went well | `#1b6b45` (`hex(0x1B6B45)`) | `#6fd39b` (`hex(0x6FD39B)`) |
| `warning` | What needs care | `#825300` (`hex(0x825300)`) | `#f2c14e` (`hex(0xF2C14E)`) |
| `secondary_bg` | Standard button | `#0000000f` (`hex8(0x0000000F)`) | `#ffffff14` (`hex8(0xFFFFFF14)`) |
| `secondary_hover` | A standard button under the pointer | `#0000001a` (`hex8(0x0000001A)`) | `#ffffff21` (`hex8(0xFFFFFF21)`) |
| `destructive_bg` | Button of an action that cannot be undone | `#b9412f` (`hex(0xB9412F)`) | `#c9483a` (`hex(0xC9483A)`) |
| `field_bg` | Fields and lists | `#ffffff99` (`hex8(0xFFFFFF99)`) | `#00000052` (`hex8(0x00000052)`) |
| `field_edge` | Edge of fields, lists, check boxes and round options | `#00000088` (`hex8(0x00000088)`) | `#ffffff74` (`hex8(0xFFFFFF74)`) |
| `switch_track` | The track of a switch that is off | `#0000006e` (`hex8(0x0000006E)`) | `#ffffff60` (`hex8(0xFFFFFF60)`) |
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
| `text_secondary` | `window_bg` | 6.87:1 | 7.69:1 |
| `text_secondary` | `card_bg` | 7.12:1 | 7.24:1 |
| `text_secondary` | `tile_bg` | 7.11:1 | 6.91:1 |
| `text_tertiary` | `window_bg` | 4.64:1 | 5.28:1 |
| `text_tertiary` | `card_bg` | 4.75:1 | 5.07:1 |
| `text_tertiary` | `tile_bg` | 4.74:1 | 4.91:1 |
| `danger` | `card_bg` | 6.18:1 | 7.49:1 |
| `info` | `card_bg` | 6.19:1 | 8.47:1 |
| `success` | `card_bg` | 6.22:1 | 9.08:1 |
| `warning` | `card_bg` | 6.32:1 | 9.91:1 |

## Edges of the controls

What tells a control from what it stands on: below 3:1 it fails.

| Edge | On | Light | Dark |
| --- | --- | --- | --- |
| `field_edge` | `window_bg` | 4.15:1 | 4.37:1 |
| `field_edge` | `card_bg` | 4.35:1 | 4.16:1 |
| `field_edge` | `tile_bg` | 4.34:1 | 4.01:1 |
| `switch_track` | `window_bg` | 3.1:1 | 3.53:1 |
| `switch_track` | `card_bg` | 3.13:1 | 3.5:1 |
| `switch_track` | `tile_bg` | 3.13:1 | 3.44:1 |

## Badges

A badge writes in a colour over 16 % of the same colour. It is judged as a text.

| Ink | On | Light | Dark |
| --- | --- | --- | --- |
| `danger` | `window_bg` | 4.54:1 | 6.26:1 |
| `danger` | `card_bg` | 4.83:1 | 5.58:1 |
| `danger` | `tile_bg` | 4.82:1 | 5.2:1 |
| `info` | `window_bg` | 4.6:1 | 6.87:1 |
| `info` | `card_bg` | 4.89:1 | 6.11:1 |
| `info` | `tile_bg` | 4.87:1 | 5.69:1 |
| `success` | `window_bg` | 4.63:1 | 7.26:1 |
| `success` | `card_bg` | 4.92:1 | 6.45:1 |
| `success` | `tile_bg` | 4.9:1 | 6:1 |
| `warning` | `window_bg` | 4.7:1 | 7.77:1 |
| `warning` | `card_bg` | 4.99:1 | 6.89:1 |
| `warning` | `tile_bg` | 4.98:1 | 6.41:1 |
