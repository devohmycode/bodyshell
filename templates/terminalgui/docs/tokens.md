# Design tokens

The colours of this app, in light and in dark, as `src/Bodyshell/Theming/light.json and src/Bodyshell/Theming/dark.json` sets them. Change them there; `tokens.json`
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

As `src/Bodyshell/Theming/light.json and src/Bodyshell/Theming/dark.json` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `background` | The app's background | `#f4f5f7` | `#1c1f25` |
| `surface` | Cards, dialogs, notifications, the selected row of a list without the focus | `#ffffff` | `#252930` |
| `text` | Text | `#1f2329` | `#d5d7db` |
| `text-muted` | Hints, the status bar, inactive tabs | `#5b636e` | `#9aa1ab` |
| `accent` | The current page, focus, selection, links | `#2f6a85` | `#79b4cf` |
| `success` | Done, valid | `#1d7350` | `#5fc49a` |
| `warning` | Needs a look | `#8a5a00` | `#e2b552` |
| `danger` | Errors, deleting | `#b02e26` | `#ee8077` |
| `border` | Borders and rules | `#c9cdd4` | `#3b4049` |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `text` | `background` | 14.47:1 | 11.46:1 |
| `text` | `surface` | 15.78:1 | 10.13:1 |
| `text-muted` | `background` | 5.57:1 | 6.34:1 |
| `text-muted` | `surface` | 6.08:1 | 5.6:1 |
| `accent` | `background` | 5.47:1 | 7.27:1 |
| `accent` | `surface` | 5.96:1 | 6.43:1 |
| `success` | `background` | 5.32:1 | 7.74:1 |
| `warning` | `background` | 5.43:1 | 8.62:1 |
| `danger` | `background` | 5.9:1 | 6.28:1 |
| `background` | `accent` | 5.47:1 | 7.27:1 |
