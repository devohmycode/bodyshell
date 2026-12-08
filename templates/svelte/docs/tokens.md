# Design tokens

The colours of this app, in light and in dark, as `src/styles/theme.css` sets them. Change them there; `tokens.json`
holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again
and checks the pairs below: a text below 3:1 on what it stands on fails, below 4.5:1 it warns.

## Common names

The names all the templates share, and the token each one is here.

| Name | Token |
| --- | --- |
| background | `--bg` |
| surface | `--panel` |
| text | `--fg` |
| text-muted | `--muted` |
| accent | `--accent` |
| success | `--success` |
| warning | `--warning` |
| danger | `--danger` |
| border | `--line` |

## Tokens

As `src/styles/theme.css` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `--bg` | Window background | `#f3f4f6` (`220 14% 96%`) | `#1d1f25` (`225 12% 13%`) |
| `--bg-deep` | Title bar and rail background | `#eaecf0` (`220 16% 93%`) | `#181a20` (`225 14% 11%`) |
| `--panel` | Cards | `#ffffff` (`0 0% 100%`) | `#272930` (`225 10% 17%`) |
| `--nested` | The folded part of a card | `#f6f7f8` (`220 14% 97%`) | `#212329` (`225 12% 14.5%`) |
| `--fg` | Text | `#23272f` (`222 14% 16%`) | `#c7c7c7` (`0 0% 78%`) |
| `--muted` | Secondary text | `#636874` (`220 8% 42%`) | `#9e9e9e` (`0 0% 62%`) |
| `--line` | Borders and separators | `#d8dadf` (`220 10% 86%`) | `#383b42` (`225 8% 24%`) |
| `--accent` | Accent | `#4d616a` (`var(--accent-h) var(--accent-s) 36%`) | `#7d95a1` (`var(--accent-h) var(--accent-s) 56%`) |
| `--accent-fg` | Text on the accent | `#ffffff` (`0 0% 100%`) | `#060809` (`210 20% 3%`) |
| `--on-colour` | What is drawn over a colour: a switch's thumb, a swatch's tick, the app mark's letter, the close button's cross | `#ffffff` (`0 0% 100%`) | `#ffffff` (`0 0% 100%`) |
| `--title` | The page's title | `#23272f` (`var(--fg)`) | `#f5f5f5` (`0 0% 96%`) |
| `--icon` | Icons | `#595e69` (`220 8% 38%`) | `#9ca3ab` (`210 8% 64%`) |
| `--input` | Background of fields and buttons | `#eeeff2` (`220 12% 94%`) | `#22242a` (`225 10% 15%`) |
| `--danger` | Errors and deleting | `#be362d` (`4 62% 46%`) | `#e27169` (`4 68% 65%`) |
| `--success` | Success | `#2a7961` (`162 48% 32%`) | `#51b899` (`162 42% 52%`) |
| `--warning` | Warnings | `#a0610d` (`34 85% 34%`) | `#e1a847` (`38 72% 58%`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `--fg` | `--bg` | 13.71:1 | 9.72:1 |
| `--fg` | `--panel` | 15.04:1 | 8.57:1 |
| `--fg` | `--input` | 13.08:1 | 9.13:1 |
| `--muted` | `--bg` | 5.08:1 | 6.14:1 |
| `--muted` | `--panel` | 5.58:1 | 5.42:1 |
| `--icon` | `--panel` | 6.48:1 | 5.7:1 |
| `--accent-fg` | `--accent` | 6.51:1 | 6.38:1 |
| `--accent` | `--panel` | 6.51:1 | 4.6:1 |
| `--danger` | `--panel` | 5.59:1 | 4.71:1 |
| `--success` | `--panel` | 5.25:1 | 5.99:1 |
| `--warning` | `--panel` | 5:1 | 6.86:1 |
