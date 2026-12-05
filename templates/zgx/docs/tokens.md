# Design tokens

The colours of this app, in light and in dark, as `ui/ds/themes/zeron-light.json and ui/ds/themes/zeron-dark.json` sets them. Change them there; `tokens.json`
holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again
and checks the pairs below: a text below 3:1 on what it stands on fails, below 4.5:1 it warns.

## Common names

The names all the templates share, and the token each one is here.

| Name | Token |
| --- | --- |
| background | `background` |
| surface | `surface.raised` |
| text | `text.primary` |
| text-muted | `text.secondary` |
| accent | `accent` |
| success | `success` |
| warning | `warning` |
| danger | `danger` |
| border | `border` |

## Tokens

As `ui/ds/themes/zeron-light.json and ui/ds/themes/zeron-dark.json` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `background` | Tint over the window's blur | `#f5f5f7b8` | `#0b0b0dcc` |
| `glass.tint` | Tint of glass panels | `#f3f3f5cc` | `#0d0d0dcc` |
| `zeron.diff.sticky.tint` |  | `#f5f5f759` | `#0b0b0d1f` |
| `zeron.diff.sticky.solid` |  | `#f5f5f7` | `#0b0b0d` |
| `popover.bg` | Background of menus | `#ffffff` | `#2a2a2f` |
| `surface.sunken` | Hollows (fields, tracks) | `#0000000d` | `#000000c2` |
| `surface.base` | Base surface | `#ffffff66` | `#ffffff08` |
| `surface.raised` | Cards | `#ffffffc7` | `#ffffff0f` |
| `surface.overlay` | Menus, floating panels | `#fcfcfde6` | `#1b1b1ee0` |
| `text.primary` | Main text | `#1b1b1d` | `#ededef` |
| `text.secondary` | Secondary text | `#1b1b1da3` (`alpha({text.primary}, 0.64)`) | `#ededef99` (`alpha({text.primary}, 0.6)`) |
| `text.tertiary` | Hints | `#1b1b1d73` (`alpha({text.primary}, 0.45)`) | `#ededef6b` (`alpha({text.primary}, 0.42)`) |
| `text.disabled` | Disabled text | `#1b1b1d47` (`alpha({text.primary}, 0.28)`) | `#ededef47` (`alpha({text.primary}, 0.28)`) |
| `border` | Outlines and separators | `#00000024` | `#ffffff12` |
| `border.subtle` | Quieter outlines | `#00000017` | `#ffffff0a` |
| `border.strong` | Stronger outlines | `#0000002e` | `#ffffff2e` |
| `accent` | The theme's accent (violet) | `#7a55c4` | `#9277b0` |
| `accent.hover` | The accent under the pointer | `#6d48b8` | `#9e85bb` |
| `accent.text` | Text on the accent | `#ffffff` | `#0b0b0c` |
| `hover` | Hover | `#0000000a` | `#ffffff0d` |
| `pressed` | Press | `#00000012` | `#ffffff17` |
| `selection.item` |  | `#ffffffeb` | `#ffffff1a` |
| `selection` |  | `#7a55c433` (`alpha({accent}, 0.2)`) |  |
| `selection.inactive` |  | `#1b1b1d1f` (`alpha({text.primary}, 0.12)`) |  |
| `scrollbar.track` |  | `#00000000` | `#00000000` |
| `scrollbar.thumb` |  | `#1b1b1d42` (`alpha({text.primary}, 0.26)`) | `#ededef42` (`alpha({text.primary}, 0.26)`) |
| `scrollbar.thumb.active` |  | `#1b1b1d70` (`alpha({text.primary}, 0.44)`) | `#ededef70` (`alpha({text.primary}, 0.44)`) |
| `caption.text` |  | `#1b1b1d` (`{text.primary}`) | `#ededef` (`{text.primary}`) |
| `caption.text.hover` |  | `#1b1b1d` (`{text.primary}`) | `#ededef` (`{text.primary}`) |
| `caption.text.inactive` |  | `#1b1b1d` (`{text.primary}`) | `#ededef` (`{text.primary}`) |
| `caption.hover` |  | `#1a1a1a0f` (`{zeron.bar.hover}`) | `#ebebeb1c` (`{zeron.bar.hover}`) |
| `caption.pressed` |  | `#1a1a1a0b` | `#ebebeb14` |
| `caption.close` |  | `#e81123` | `#e81123` |
| `caption.close.pressed` |  | `#e81123cc` | `#e81123cc` |
| `caption.close.text` |  | `#ffffff` | `#ffffff` |
| `caption.close.text.pressed` |  | `#ffffffcc` | `#ffffffcc` |
| `backdrop` | The veil under a dialog | `#0000002e` | `#00000059` |
| `focus.ring` | Focus ring | `#7a55c499` (`alpha({accent}, 0.6)`) | `#9277b099` (`alpha({accent}, 0.6)`) |
| `zeron.window` | Background of the opaque window | `#f6f6f7` | `#0e0e10` |
| `zeron.solid.secondary` |  | `#1b1b1dbd` (`alpha({text.primary}, 0.74)`) |  |
| `zeron.solid.tertiary` |  | `#1b1b1da3` (`alpha({text.primary}, 0.64)`) |  |
| `zeron.bar.hover` |  | `#1a1a1a0f` | `#ebebeb1c` |
| `zeron.bar.pressed` |  | `#1a1a1a1a` | `#ebebeb29` |
| `zeron.bar.ink` |  | `#6a6a6b` | `#949496` |
| `zeron.sidebar.tint` |  | `#1a1a1a0d` | `#ebebeb0d` |
| `zeron.tab.selected` |  | `#1a1a1a1a` | `#ebebeb1a` |
| `zeron.tab.hover` |  | `#1a1a1a0f` | `#ebebeb0f` |
| `zeron.syntax.text` |  | `#1b1b1deb` (`alpha({text.primary}, 0.92)`) | `#ededefe6` (`alpha({text.primary}, 0.9)`) |
| `zeron.syntax.comment` |  | `#1b1b1d80` (`alpha({text.primary}, 0.5)`) | `#ededef75` (`alpha({text.primary}, 0.46)`) |
| `zeron.syntax.operator` |  | `#1b1b1db3` (`alpha({text.primary}, 0.7)`) | `#ededefa8` (`alpha({text.primary}, 0.66)`) |
| `zeron.syntax.punctuation` |  | `#1b1b1d85` (`alpha({text.primary}, 0.52)`) | `#ededef80` (`alpha({text.primary}, 0.5)`) |
| `zeron.syntax.url` |  | `#1b1b1d73` (`alpha({text.primary}, 0.45)`) | `#ededef6b` (`alpha({text.primary}, 0.42)`) |
| `zeron.syntax.quote` |  | `#1b1b1d9e` (`alpha({text.primary}, 0.62)`) | `#ededef99` (`alpha({text.primary}, 0.6)`) |
| `zeron.syntax.meta` |  | `#1b1b1d9e` (`alpha({text.primary}, 0.62)`) | `#ededef99` (`alpha({text.primary}, 0.6)`) |
| `zeron.edge` |  | `#0000002e` | `#ffffff0d` |
| `zeron.mark.border` |  | `#0000001c` |  |
| `zeron.well.edge` |  | `#00000012` | `#ffffff17` |
| `zeron.switch.track` |  | `#00000017` | `#ffffff24` |
| `zeron.switch.on` |  | `#7a55c4d1` (`alpha({accent}, 0.82)`) | `#9277b0c7` (`alpha({accent}, 0.78)`) |
| `zeron.selected.bg` |  | `#ffffffeb` | `#ffffff1c` |
| `zeron.selected.ring` |  | `#00000033` | `#ffffff14` |
| `zeron.selected.flat.bg` |  | `#00000012` | `#ebebeb24` |
| `zeron.segmented.thumb` |  | `#ffffff8c` |  |
| `zeron.primary.bg` |  | `#1b1b1d` | `#ececee` |
| `zeron.primary.hover` |  | `#2d2d31` | `#ffffff` |
| `zeron.primary.active` |  | `#000000` | `#d2d2d7` |
| `zeron.primary.text` |  | `#ffffff` | `#0b0b0c` |
| `zeron.secondary.bg` |  | `#0000000d` | `#ffffff14` |
| `zeron.secondary.hover` |  | `#00000014` | `#ffffff1f` |
| `zeron.secondary.active` |  | `#0000001c` | `#ffffff29` |
| `zeron.accent.active` |  | `#603da8` | `#83699f` |
| `zeron.menu.tint` |  | `#ffffff73` | `#08080826` |
| `zeron.menu.solid` |  | `#fbfbfc` | `#1c1c1f` |
| `zeron.menu.selected` |  | `#0000000f` | `#ebebeb17` |
| `zeron.effort.none` |  | `#66666f` |  |
| `zeron.effort.minimal` |  | `#56727a` |  |
| `zeron.effort.low` |  | `#466a93` |  |
| `zeron.effort.medium` |  | `#5a4fc0` |  |
| `zeron.effort.high` |  | `#8c45a3` |  |
| `zeron.effort.xhigh` |  | `#9f6c12` |  |
| `zeron.effort.max` |  | `#b4511f` |  |
| `zeron.status.working` |  | `#1b1b1da3` (`{text.secondary}`) | `#ededef99` (`{text.secondary}`) |
| `zeron.status.dot.working` |  | `#1b1b1da3` (`{text.secondary}`) | `#ededef99` (`{text.secondary}`) |
| `zeron.drop.scrim` |  | `#00000036` | `#00000066` |
| `zeron.lightbox.scrim` |  | `#f3f3f5eb` | `#060607e0` |
| `zeron.composer.tint` |  | `#ffffff59` | `#08080826` |
| `zeron.composer.tray.tint` |  | `#ffffff59` (`{zeron.composer.tint}`) | `#08080826` (`{zeron.composer.tint}`) |
| `zeron.composer.solid` |  | `#ffffff` | `#18181b` |
| `zeron.composer.edge` |  | `#3b475a1f` | `#c7d2de17` |
| `zeron.island.tint` |  | `#ffffff73` | `#1b1b1cbf` |
| `zeron.palette.tint` |  | `#ffffff73` (`{zeron.menu.tint}`) | `#08080826` (`{zeron.menu.tint}`) |
| `zeron.settings.tint` |  | `#1a1a1a0b` | `#ebebeb0b` |
| `zeron.settings.note` |  | `#00000009` | `#ffffff09` |
| `zeron.settings.comment` |  | `#0000000d` | `#ffffff0d` |
| `zeron.field.bg` |  | `#ffffff99` | `#00000038` |
| `zeron.field.glass` |  | `#ffffff59` | `#ebebeb0f` |
| `zeron.field.glass_hover` |  | `#ffffffcc` | `#ebebeb1a` |
| `zeron.field.hover` |  | `#ffffffcc` | `#0000004d` |
| `zeron.field.edge` |  | `#0000001f` | `#ffffff14` |
| `zeron.field.edge_hover` |  | `#00000038` | `#ffffff26` |
| `zeron.check.bg` |  | `#ffffffcc` | `#00000038` |
| `zeron.check.edge` |  | `#00000038` | `#ffffff38` |
| `zeron.tone.accent.ink` |  | `#7a55c4` (`{accent}`) |  |
| `zeron.tone.accent.wash` |  | `#7a55c41a` (`alpha({accent}, 0.1)`) | `#9277b033` (`alpha({accent}, 0.2)`) |
| `zeron.tone.accent.edge` |  | `#7a55c447` (`alpha({accent}, 0.28)`) | `#9277b066` (`alpha({accent}, 0.4)`) |
| `zeron.accents.default` |  | `#7a55c4` | `#9277b0` |
| `zeron.dialog.tint` |  | `#ffffff73` (`{zeron.menu.tint}`) | `#08080826` (`{zeron.menu.tint}`) |
| `danger` | Errors |  | `#f87171` |
| `warning` | Warnings |  | `#facc15` |
| `success` | Success |  | `#34d399` |
| `info` |  |  | `#60a5fa` |
| `zeron.wall.scrim` |  |  | `#0e0e1038` (`alpha({zeron.window}, 0.22)`) |
| `zeron.wall.veil` |  |  | `#0e0e10a8` (`alpha({zeron.window}, 0.66)`) |
| `zeron.match.wash` |  |  | `#9277b057` (`alpha({accent}, 0.34)`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `text.primary` | `background` | 15.83:1 | 16.76:1 |
| `text.primary` | `surface.raised` | 16.91:1 | 14.53:1 |
| `text.primary` | `surface.overlay` | 16.69:1 | 14.94:1 |
| `text.secondary` | `background` | 5:1 | 6.38:1 |
| `text.secondary` | `surface.raised` | 5.13:1 | 6.01:1 |
| `accent.text` | `accent` | 5.35:1 | 5.14:1 |
