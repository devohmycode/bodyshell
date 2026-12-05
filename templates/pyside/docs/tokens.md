# Design tokens

The colours of this app, in light and in dark, as `src/bodyshell/palette/light.json and src/bodyshell/palette/dark.json` sets them. Change them there; `tokens.json`
holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again
and checks the pairs below: a text below 3:1 on what it stands on fails, below 4.5:1 it warns.

## Common names

The names all the templates share, and the token each one is here.

| Name | Token |
| --- | --- |
| background | `background` |
| surface | `surface` |
| text | `text` |
| text-muted | `text-muted` |
| accent | `accent` |
| success | `success` |
| warning | `warning` |
| danger | `danger` |
| border | `border` |

## Tokens

As `src/bodyshell/palette/light.json and src/bodyshell/palette/dark.json` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `background` | The window's background | `#f4f5f7` | `#1c1f25` |
| `surface` | Cards, fields, lists | `#ffffff` | `#252930` |
| `pane` | The navigation pane | `#eaecf0` | `#17191e` |
| `control` | Buttons at rest | `#ffffff` | `#2f343c` |
| `text` | Text | `#1f2329` | `#d5d7db` |
| `text-muted` | Hints and secondary text | `#5b636e` | `#9aa1ab` |
| `accent` | The current page, focus, selection, links; the Appearance page can replace it | `#2f6a85` | `#79b4cf` |
| `accent-text` | Text on the accent | `#ffffff` | `#111417` |
| `success` | Done, valid | `#1d7350` | `#5fc49a` |
| `warning` | Needs a look | `#8a5a00` | `#e2b552` |
| `danger` | Errors, deleting | `#b02e26` | `#ee8077` |
| `border` | Borders of cards, the line beside the pane | `#c9cdd4` | `#3b4049` |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `text` | `background` | 14.47:1 | 11.46:1 |
| `text` | `surface` | 15.78:1 | 10.13:1 |
| `text` | `pane` | 13.34:1 | 12.2:1 |
| `text` | `control` | 15.78:1 | 8.69:1 |
| `text-muted` | `background` | 5.57:1 | 6.34:1 |
| `text-muted` | `surface` | 6.08:1 | 5.6:1 |
| `text-muted` | `pane` | 5.14:1 | 6.75:1 |
| `accent` | `background` | 5.47:1 | 7.27:1 |
| `accent` | `surface` | 5.96:1 | 6.43:1 |
| `accent` | `pane` | 5.04:1 | 7.74:1 |
| `accent-text` | `accent` | 5.96:1 | 8.13:1 |
| `success` | `surface` | 5.8:1 | 6.85:1 |
| `warning` | `surface` | 5.93:1 | 7.62:1 |
| `danger` | `surface` | 6.43:1 | 5.55:1 |
