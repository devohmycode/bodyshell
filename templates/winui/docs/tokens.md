# Design tokens

The colours of this app, in light and in dark, as `src/Bodyshell/Styles/Theme.xaml` sets them. Change them there; `tokens.json`
holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again
and checks the pairs below: a text below 3:1 on what it stands on fails, below 4.5:1 it warns.

## Common names

The names all the templates share, and the token each one is here.

| Name | Token |
| --- | --- |
| background | `SolidBackgroundFillColorBaseBrush` |
| surface | `CardBackgroundFillColorDefaultBrush` |
| text | `TextFillColorPrimaryBrush` |
| text-muted | `TextFillColorSecondaryBrush` |
| accent | `AccentFillColorDefaultBrush` |
| success | `SystemFillColorSuccessBrush` |
| warning | `SystemFillColorCautionBrush` |
| danger | `SystemFillColorCriticalBrush` |
| border | `CardStrokeColorDefaultBrush` |

## Tokens

As `src/Bodyshell/Styles/Theme.xaml` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `SystemFillColorCritical` | The critical colour, which errors and the danger button take | `#c42b1c` | `#ff99a4` |
| `TextOnAccentFillColorPrimary` | Text on the accent and on the danger button | `#ffffff` | `#000000` |
| `TextOnAccentFillColorSecondary` | Text on a pressed danger button | `#ffffffb3` (`#B3FFFFFF`) | `#00000080` (`#80000000`) |
| `SolidBackgroundFillColorBaseBrush` | The window: what Mica and Acrylic are close to, and the Plain choice shows | `#f3f3f3` | `#202020` |
| `SolidBackgroundFillColorTertiaryBrush` | Under a toast | `#f9f9f9` | `#282828` |
| `CardBackgroundFillColorDefaultBrush` | Cards | `#ffffffb3` (`#B3FFFFFF`) | `#ffffff0d` (`#0DFFFFFF`) |
| `CardBackgroundFillColorSecondaryBrush` | The header of a table | `#f6f6f680` (`#80F6F6F6`) | `#ffffff08` (`#08FFFFFF`) |
| `CardStrokeColorDefaultBrush` | Outlines of cards | `#0000000f` (`#0F000000`) | `#00000019` (`#19000000`) |
| `TextFillColorPrimaryBrush` | Text | `#000000e4` (`#E4000000`) | `#ffffff` |
| `TextFillColorSecondaryBrush` | Secondary text, hints | `#0000009e` (`#9E000000`) | `#ffffffc5` (`#C5FFFFFF`) |
| `AccentFillColorDefaultBrush` | The accent: main buttons, selection (Windows' own, or the one the Appearance page picks) | `#005fb8` (`{ThemeResource SystemAccentColorDark1}`) | `#60cdff` (`{ThemeResource SystemAccentColorLight2}`) |
| `AccentTextFillColorPrimaryBrush` | Links, accent icons | `#003e92` (`{ThemeResource SystemAccentColorDark2}`) | `#99ebff` (`{ThemeResource SystemAccentColorLight3}`) |
| `TextOnAccentFillColorPrimaryBrush` | Text on the accent | `#ffffff` (`{ThemeResource TextOnAccentFillColorPrimary}`) | `#000000` (`{ThemeResource TextOnAccentFillColorPrimary}`) |
| `SystemFillColorCriticalBrush` | Errors | `#c42b1c` (`{ThemeResource SystemFillColorCritical}`) | `#ff99a4` (`{ThemeResource SystemFillColorCritical}`) |
| `SystemFillColorSuccessBrush` | Done, valid | `#0f7b0f` | `#6ccb5f` |
| `SystemFillColorCautionBrush` | Needs a look | `#9d5d00` | `#fce100` |
| `DangerButtonBackground` | The button of an action that cannot be undone | `#c42b1c` (`{ThemeResource SystemFillColorCritical}`) | `#ff99a4` (`{ThemeResource SystemFillColorCritical}`) |
| `DangerButtonBackgroundPointerOver` | That button under the pointer | `#c42b1ce6` (`{ThemeResource SystemFillColorCritical} @0.9`) | `#ff99a4e6` (`{ThemeResource SystemFillColorCritical} @0.9`) |
| `DangerButtonBackgroundPressed` | That button pressed | `#c42b1ccc` (`{ThemeResource SystemFillColorCritical} @0.8`) | `#ff99a4cc` (`{ThemeResource SystemFillColorCritical} @0.8`) |
| `DangerButtonForeground` | Its text | `#ffffff` (`{ThemeResource TextOnAccentFillColorPrimary}`) | `#000000` (`{ThemeResource TextOnAccentFillColorPrimary}`) |
| `DangerButtonForegroundPointerOver` | Its text under the pointer | `#ffffff` (`{ThemeResource TextOnAccentFillColorPrimary}`) | `#000000` (`{ThemeResource TextOnAccentFillColorPrimary}`) |
| `DangerButtonForegroundPressed` | Its text pressed | `#ffffffb3` (`{ThemeResource TextOnAccentFillColorSecondary}`) | `#00000080` (`{ThemeResource TextOnAccentFillColorSecondary}`) |
| `SystemAccentColorDark2` | A shade of the accent: Windows 11's default blue, replaced at startup | `#003e92` | `#003e92` |
| `SystemAccentColorDark1` | A shade of the accent: Windows 11's default blue, replaced at startup | `#005fb8` | `#005fb8` |
| `SystemAccentColorLight2` | A shade of the accent: Windows 11's default blue, replaced at startup | `#60cdff` | `#60cdff` |
| `SystemAccentColorLight3` | A shade of the accent: Windows 11's default blue, replaced at startup | `#99ebff` | `#99ebff` |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `TextFillColorPrimaryBrush` | `SolidBackgroundFillColorBaseBrush` | 15.73:1 | 16.29:1 |
| `TextFillColorPrimaryBrush` | `CardBackgroundFillColorDefaultBrush` | 16.77:1 | 14.09:1 |
| `TextFillColorPrimaryBrush` | `CardBackgroundFillColorSecondaryBrush` | 15.91:1 | 14.94:1 |
| `TextFillColorPrimaryBrush` | `SolidBackgroundFillColorTertiaryBrush` | 16.47:1 | 14.74:1 |
| `TextFillColorSecondaryBrush` | `SolidBackgroundFillColorBaseBrush` | 5.99:1 | 10.17:1 |
| `TextFillColorSecondaryBrush` | `CardBackgroundFillColorDefaultBrush` | 6.13:1 | 9.03:1 |
| `AccentTextFillColorPrimaryBrush` | `CardBackgroundFillColorDefaultBrush` | 9.68:1 | 10.52:1 |
| `TextOnAccentFillColorPrimaryBrush` | `AccentFillColorDefaultBrush` | 6.31:1 | 11.67:1 |
| `DangerButtonForeground` | `DangerButtonBackground` | 5.66:1 | 10.34:1 |
| `SystemFillColorCriticalBrush` | `CardBackgroundFillColorDefaultBrush` | 5.49:1 | 6.94:1 |
| `SystemFillColorSuccessBrush` | `CardBackgroundFillColorDefaultBrush` | 5.28:1 | 6.94:1 |
| `SystemFillColorCautionBrush` | `CardBackgroundFillColorDefaultBrush` | 5.09:1 | 10.67:1 |
