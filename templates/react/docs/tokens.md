# Design tokens

The colours of this app, in light and in dark, as `src/index.css` sets them. Change them there; `tokens.json`
holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again
and checks the pairs below: a text below 3:1 on what it stands on fails, below 4.5:1 it warns.

## Common names

The names all the templates share, and the token each one is here.

| Name | Token |
| --- | --- |
| background | `--background` |
| surface | `--card` |
| text | `--foreground` |
| text-muted | `--muted-foreground` |
| accent | `--primary` |
| success | `--success` |
| warning | `--warning` |
| danger | `--destructive` |
| border | `--border` |

## Tokens

As `src/index.css` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `--background` | Page background | `#fdfdfe` (`oklch(0.995 0.001 270)`) | `#070709` (`oklch(0.13 0.004 270)`) |
| `--foreground` | Text | `#0e0f14` (`oklch(0.17 0.01 270)`) | `#f1f2f4` (`oklch(0.96 0.003 270)`) |
| `--card` | Cards | `#ffffff` (`oklch(1 0 0)`) | `#0e0f12` (`oklch(0.17 0.005 270)`) |
| `--card-foreground` | Text on cards | `#0e0f14` (`oklch(0.17 0.01 270)`) | `#f1f2f4` (`oklch(0.96 0.003 270)`) |
| `--popover` | Menus and dialogs | `#ffffff` (`oklch(1 0 0)`) | `#131416` (`oklch(0.19 0.005 270)`) |
| `--popover-foreground` | Text in menus and dialogs | `#0e0f14` (`oklch(0.17 0.01 270)`) | `#f1f2f4` (`oklch(0.96 0.003 270)`) |
| `--primary` | Accent: main buttons, links, selection | `#425bdd` (`oklch(0.53 0.2 270)`) | `#5b79f7` (`oklch(0.62 0.19 270)`) |
| `--primary-foreground` | Text on the accent | `#fcfcfc` (`oklch(0.99 0 0)`) | `#080b14` (`oklch(0.15 0.02 270)`) |
| `--secondary` | Quiet buttons | `#f2f3f5` (`oklch(0.965 0.003 270)`) | `#191a1d` (`oklch(0.22 0.006 270)`) |
| `--secondary-foreground` | Text on quiet buttons | `#14161b` (`oklch(0.2 0.01 270)`) | `#f1f2f4` (`oklch(0.96 0.003 270)`) |
| `--muted` | Quiet backgrounds | `#f2f3f5` (`oklch(0.965 0.003 270)`) | `#17181b` (`oklch(0.21 0.005 270)`) |
| `--muted-foreground` | Secondary text | `#666970` (`oklch(0.52 0.012 270)`) | `#96989f` (`oklch(0.68 0.01 270)`) |
| `--accent` | Hover and selected backgrounds | `#eff0f3` (`oklch(0.955 0.004 270)`) | `#1c1d20` (`oklch(0.23 0.006 270)`) |
| `--accent-foreground` | Text on hover and selected backgrounds | `#14161b` (`oklch(0.2 0.01 270)`) | `#f1f2f4` (`oklch(0.96 0.003 270)`) |
| `--destructive` | Errors and deleting | `#e7000b` (`oklch(0.577 0.245 27.325)`) | `#ff6467` (`oklch(0.704 0.191 22.216)`) |
| `--warning` | Warnings | `#bb4d00` (`oklch(0.555 0.163 48.998)`) | `#fe9a00` (`oklch(0.769 0.188 70.08)`) |
| `--success` | Success | `#007a55` (`oklch(0.508 0.118 165.612)`) | `#00bc7d` (`oklch(0.696 0.17 162.48)`) |
| `--border` | Borders and separators | `#e3e4e7` (`oklch(0.92 0.004 270)`) | `#ffffff12` (`oklch(1 0 0 / 7%)`) |
| `--input` | Edge of fields, check boxes and round options, and the track of a switch that is off | `#898c94` (`oklch(0.64 0.012 270)`) | `#ffffff61` (`oklch(1 0 0 / 38%)`) |
| `--ring` | Focus ring | `#425bdd` (`oklch(0.53 0.2 270)`) | `#5b79f7` (`oklch(0.62 0.19 270)`) |
| `--sidebar` | Sidebar | `#f6f7f9` (`oklch(0.975 0.003 270)`) | `#030405` (`oklch(0.105 0.004 270)`) |
| `--sidebar-foreground` | Text in the sidebar | `#0e0f14` (`oklch(0.17 0.01 270)`) | `#f1f2f4` (`oklch(0.96 0.003 270)`) |
| `--sidebar-accent` | Hovered and selected sidebar items | `#e6e8eb` (`oklch(0.93 0.005 270)`) | `#151619` (`oklch(0.2 0.006 270)`) |
| `--sidebar-accent-foreground` | Text of hovered and selected sidebar items | `#0e0f14` (`oklch(0.17 0.01 270)`) | `#f1f2f4` (`oklch(0.96 0.003 270)`) |
| `--sidebar-border` | Sidebar border | `#e3e4e7` (`oklch(0.92 0.004 270)`) | `#ffffff0f` (`oklch(1 0 0 / 6%)`) |
| `--chart-1` | Chart series 1 | `#2a78d6` | `#3987e5` |
| `--chart-2` | Chart series 2 | `#eb6834` | `#d95926` |
| `--chart-3` | Chart series 3 | `#1baf7a` | `#199e70` |
| `--chart-4` | Chart series 4 | `#eda100` | `#c98500` |
| `--chart-5` | Chart series 5 | `#e87ba4` | `#d55181` |
| `--chart-6` | Chart series 6 | `#008300` | `#0ca30c` |
| `--chart-7` | Chart series 7 | `#7a5ad1` | `#9278e6` |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `--foreground` | `--background` | 18.85:1 | 17.91:1 |
| `--card-foreground` | `--card` | 19.13:1 | 17.02:1 |
| `--popover-foreground` | `--popover` | 19.13:1 | 16.44:1 |
| `--primary-foreground` | `--primary` | 5.43:1 | 5.19:1 |
| `--secondary-foreground` | `--secondary` | 16.36:1 | 15.41:1 |
| `--muted-foreground` | `--background` | 5.43:1 | 6.98:1 |
| `--muted-foreground` | `--card` | 5.51:1 | 6.63:1 |
| `--muted-foreground` | `--popover` | 5.51:1 | 6.41:1 |
| `--foreground` | `--card` | 19.13:1 | 17.02:1 |
| `--foreground` | `--popover` | 19.13:1 | 16.44:1 |
| `--muted-foreground` | `--muted` | 4.98:1 | 6.15:1 |
| `--accent-foreground` | `--accent` | 15.88:1 | 15.04:1 |
| `--sidebar-foreground` | `--sidebar` | 17.79:1 | 18.27:1 |
| `--sidebar-accent-foreground` | `--sidebar-accent` | 15.56:1 | 16.12:1 |
| `--primary` | `--background` | 5.5:1 | 5.3:1 |
| `--destructive` | `--background` | 4.7:1 | 6.96:1 |
| `--success` | `--background` | 5.29:1 | 8.16:1 |
| `--warning` | `--background` | 4.98:1 | 9.38:1 |

## Edges of the controls

What tells a control from what it stands on: below 3:1 it fails.

| Edge | On | Light | Dark |
| --- | --- | --- | --- |
| `--input` | `--background` | 3.32:1 | 3.47:1 |
| `--input` | `--card` | 3.37:1 | 3.3:1 |
| `--input` | `--popover` | 3.37:1 | 3.19:1 |
| `--input` | `--muted` | 3.04:1 | 3.06:1 |
| `--input` | `--sidebar` | 3.13:1 | 3.43:1 |
