# Design tokens

The colours of this app, in light and in dark, as `src/Bodyshell/Styles/Soft.axaml` sets them. Change them there; `tokens.json`
holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again
and checks the pairs below: a text below 3:1 on what it stands on fails, below 4.5:1 it warns.

## Common names

The names all the templates share, and the token each one is here.

| Name | Token |
| --- | --- |
| background | `PageBrush` |
| surface | `SurfaceBrush` |
| text | `TextPrimaryBrush` |
| text-muted | `TextSecondaryBrush` |
| accent | `AccentBrush` |
| success | `SuccessBrush` |
| warning | `WarningBrush` |
| danger | `DangerBrush` |
| border | `SubtleBorderBrush` |

## Tokens

As `src/Bodyshell/Styles/Soft.axaml` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `PageBrush` | Window background | `#f6f5f1` | `#1b1b19` |
| `SurfaceBrush` | Cards, navigation pane | `#ffffff` | `#262624` |
| `SurfaceAltBrush` | Badges, hover, insets | `#efede6` | `#31312e` |
| `SubtleBorderBrush` | Quiet outlines | `#00000016` (`#16000000`) | `#ffffff1c` (`#1CFFFFFF`) |
| `TextPrimaryBrush` | Text | `#1f1e1d` | `#f1efe8` |
| `TextSecondaryBrush` | Secondary text, captions | `#6b6a66` | `#aeaca4` |
| `DangerBrush` | Errors, deleting | `#c73a39` | `#f09595` |
| `DangerFaintBrush` | Background of an error notice | `#c73a391a` (`#1AC73A39`) | `#f0959526` (`#26F09595`) |
| `SuccessBrush` | Success | `#0f7a5a` | `#5dcaa5` |
| `SuccessFaintBrush` | Background of a success notice | `#0f7a5a1a` (`#1A0F7A5A`) | `#5dcaa526` (`#265DCAA5`) |
| `WarningBrush` | Warnings | `#9a5b0c` | `#ef9f27` |
| `WarningFaintBrush` | Background of a warning notice | `#9a5b0c1f` (`#1F9A5B0C`) | `#ef9f2726` (`#26EF9F27`) |
| `StatusDangerFaintBrush` | Background of an error status | `#c73a3912` (`#12C73A39`) | `#f0959526` (`#26F09595`) |
| `AccentBrush` | Accent (adjustable) | `#7f77dd` | `#7f77dd` |
| `AccentSoftBrush` | Selection | `#7f77dd2e` (`#2E7F77DD`) | `#7f77dd2e` (`#2E7F77DD`) |
| `AccentFaintBrush` | Tinted hover | `#7f77dd17` (`#177F77DD`) | `#7f77dd17` (`#177F77DD`) |
| `AccentStrongBrush` | Text on a tinted background | `#5f59a6` | `#5f59a6` |
| `OnAccentBrush` | Text on the accent | `#16141a` | `#16141a` |
| `ButtonBackground` | Buttons | `#ffffff` | `#262624` |
| `ButtonBackgroundPointerOver` | A button under the pointer | `#efede6` | `#31312e` |
| `ButtonBackgroundPressed` | A pressed button | `#e6e3da` | `#3a3a36` |
| `ButtonBorderBrush` | Buttons' edge | `#00000029` (`#29000000`) | `#ffffff38` (`#38FFFFFF`) |
| `ButtonBorderBrushPointerOver` | The edge of a button under the pointer | `#0000003d` (`#3D000000`) | `#ffffff4d` (`#4DFFFFFF`) |
| `ButtonBorderBrushPressed` | The edge of a pressed button | `#0000003d` (`#3D000000`) | `#ffffff4d` (`#4DFFFFFF`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `TextPrimaryBrush` | `PageBrush` | 15.26:1 | 14.99:1 |
| `TextPrimaryBrush` | `SurfaceBrush` | 16.64:1 | 13.18:1 |
| `TextPrimaryBrush` | `SurfaceAltBrush` | 14.21:1 | 11.34:1 |
| `TextPrimaryBrush` | `ButtonBackground` | 16.64:1 | 13.18:1 |
| `TextSecondaryBrush` | `PageBrush` | 4.96:1 | 7.59:1 |
| `TextSecondaryBrush` | `SurfaceBrush` | 5.41:1 | 6.67:1 |
| `OnAccentBrush` | `AccentBrush` | 4.86:1 | 4.86:1 |
| `DangerBrush` | `SurfaceBrush` | 5.13:1 | 6.81:1 |
| `SuccessBrush` | `SurfaceBrush` | 5.31:1 | 7.55:1 |
| `WarningBrush` | `SurfaceBrush` | 5.42:1 | 6.97:1 |
