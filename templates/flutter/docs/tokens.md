# Design tokens

The colours of this app, in light and in dark, as `lib/theme/app_theme.dart` sets them. Change them there; `tokens.json`
holds the same in the Design Tokens Community Group format. `npx create-bodyshell verify` reads the theme again
and checks the pairs below: a text below 3:1 on what it stands on fails, below 4.5:1 it warns.

## Common names

The names all the templates share, and the token each one is here.

| Name | Token |
| --- | --- |
| background | `surface` |
| surface | `surfaceContainerLow` |
| text | `onSurface` |
| text-muted | `onSurfaceVariant` |
| accent | `primary` |
| success | `success` |
| warning | `warning` |
| danger | `error` |
| border | `outlineVariant` |

## Tokens

As `lib/theme/app_theme.dart` sets them, light then dark: find a token there by its name, and change both values.

| Token | Role | Light | Dark |
| --- | --- | --- | --- |
| `primary` | The accent when none is chosen: filled buttons, switches, links (the Appearance page can replace it) | `#3541bb` (`Color(0xFF3541BB)`) | `#bdc2ff` (`Color(0xFFBDC2FF)`) |
| `onPrimary` | Text on the accent | `#ffffff` (`Color(0xFFFFFFFF)`) | `#07159d` (`Color(0xFF07159D)`) |
| `primaryContainer` |  | `#4f5bd5` (`Color(0xFF4F5BD5)`) | `#4f5bd5` (`Color(0xFF4F5BD5)`) |
| `onPrimaryContainer` |  | `#e7e7ff` (`Color(0xFFE7E7FF)`) | `#e7e7ff` (`Color(0xFFE7E7FF)`) |
| `primaryFixed` |  | `#e0e0ff` (`Color(0xFFE0E0FF)`) | `#e0e0ff` (`Color(0xFFE0E0FF)`) |
| `primaryFixedDim` |  | `#bdc2ff` (`Color(0xFFBDC2FF)`) | `#bdc2ff` (`Color(0xFFBDC2FF)`) |
| `onPrimaryFixed` |  | `#000668` (`Color(0xFF000668)`) | `#000668` (`Color(0xFF000668)`) |
| `onPrimaryFixedVariant` |  | `#2935b2` (`Color(0xFF2935B2)`) | `#2935b2` (`Color(0xFF2935B2)`) |
| `secondary` |  | `#565b8a` (`Color(0xFF565B8A)`) | `#bfc3f8` (`Color(0xFFBFC3F8)`) |
| `onSecondary` |  | `#ffffff` (`Color(0xFFFFFFFF)`) | `#282c59` (`Color(0xFF282C59)`) |
| `secondaryContainer` | The selected item of the navigation pane, selected chips | `#c4c8fe` (`Color(0xFFC4C8FE)`) | `#3f4371` (`Color(0xFF3F4371)`) |
| `onSecondaryContainer` | Text on a selected item | `#4e5281` (`Color(0xFF4E5281)`) | `#adb1e6` (`Color(0xFFADB1E6)`) |
| `secondaryFixed` |  | `#e0e0ff` (`Color(0xFFE0E0FF)`) | `#e0e0ff` (`Color(0xFFE0E0FF)`) |
| `secondaryFixedDim` |  | `#bfc3f8` (`Color(0xFFBFC3F8)`) | `#bfc3f8` (`Color(0xFFBFC3F8)`) |
| `onSecondaryFixed` |  | `#121743` (`Color(0xFF121743)`) | `#121743` (`Color(0xFF121743)`) |
| `onSecondaryFixedVariant` |  | `#3f4371` (`Color(0xFF3F4371)`) | `#3f4371` (`Color(0xFF3F4371)`) |
| `tertiary` |  | `#813e00` (`Color(0xFF813E00)`) | `#ffb787` (`Color(0xFFFFB787)`) |
| `onTertiary` |  | `#ffffff` (`Color(0xFFFFFFFF)`) | `#512400` (`Color(0xFF512400)`) |
| `tertiaryContainer` |  | `#a65100` (`Color(0xFFA65100)`) | `#a65100` (`Color(0xFFA65100)`) |
| `onTertiaryContainer` |  | `#ffe4d4` (`Color(0xFFFFE4D4)`) | `#ffe4d4` (`Color(0xFFFFE4D4)`) |
| `tertiaryFixed` |  | `#ffdcc7` (`Color(0xFFFFDCC7)`) | `#ffdcc7` (`Color(0xFFFFDCC7)`) |
| `tertiaryFixedDim` |  | `#ffb787` (`Color(0xFFFFB787)`) | `#ffb787` (`Color(0xFFFFB787)`) |
| `onTertiaryFixed` |  | `#311300` (`Color(0xFF311300)`) | `#311300` (`Color(0xFF311300)`) |
| `onTertiaryFixedVariant` |  | `#723600` (`Color(0xFF723600)`) | `#723600` (`Color(0xFF723600)`) |
| `error` | Errors, actions that cannot be undone | `#ba1a1a` (`Color(0xFFBA1A1A)`) | `#ffb4ab` (`Color(0xFFFFB4AB)`) |
| `onError` | Text on the error colour | `#ffffff` (`Color(0xFFFFFFFF)`) | `#690005` (`Color(0xFF690005)`) |
| `errorContainer` |  | `#ffdad6` (`Color(0xFFFFDAD6)`) | `#93000a` (`Color(0xFF93000A)`) |
| `onErrorContainer` |  | `#93000a` (`Color(0xFF93000A)`) | `#ffdad6` (`Color(0xFFFFDAD6)`) |
| `surface` | The window | `#fbf8ff` (`Color(0xFFFBF8FF)`) | `#12131a` (`Color(0xFF12131A)`) |
| `onSurface` | Text | `#1b1b22` (`Color(0xFF1B1B22)`) | `#e3e1ec` (`Color(0xFFE3E1EC)`) |
| `surfaceDim` |  | `#dbd9e3` (`Color(0xFFDBD9E3)`) | `#12131a` (`Color(0xFF12131A)`) |
| `surfaceBright` |  | `#fbf8ff` (`Color(0xFFFBF8FF)`) | `#383841` (`Color(0xFF383841)`) |
| `surfaceContainerLowest` |  | `#ffffff` (`Color(0xFFFFFFFF)`) | `#0d0e15` (`Color(0xFF0D0E15)`) |
| `surfaceContainerLow` | Cards, the navigation pane | `#f5f2fd` (`Color(0xFFF5F2FD)`) | `#1b1b22` (`Color(0xFF1B1B22)`) |
| `surfaceContainer` |  | `#efecf7` (`Color(0xFFEFECF7)`) | `#1f1f27` (`Color(0xFF1F1F27)`) |
| `surfaceContainerHigh` |  | `#e9e7f2` (`Color(0xFFE9E7F2)`) | `#292931` (`Color(0xFF292931)`) |
| `surfaceContainerHighest` |  | `#e3e1ec` (`Color(0xFFE3E1EC)`) | `#34343c` (`Color(0xFF34343C)`) |
| `onSurfaceVariant` | Secondary text, hints | `#454654` (`Color(0xFF454654)`) | `#c6c5d6` (`Color(0xFFC6C5D6)`) |
| `outline` | Outlines of text fields | `#767685` (`Color(0xFF767685)`) | `#908f9f` (`Color(0xFF908F9F)`) |
| `outlineVariant` | Outlines of cards, separators | `#c6c5d6` (`Color(0xFFC6C5D6)`) | `#454654` (`Color(0xFF454654)`) |
| `shadow` |  | `#000000` (`Color(0xFF000000)`) | `#000000` (`Color(0xFF000000)`) |
| `scrim` |  | `#000000` (`Color(0xFF000000)`) | `#000000` (`Color(0xFF000000)`) |
| `inverseSurface` |  | `#303038` (`Color(0xFF303038)`) | `#e3e1ec` (`Color(0xFFE3E1EC)`) |
| `onInverseSurface` |  | `#f2effa` (`Color(0xFFF2EFFA)`) | `#303038` (`Color(0xFF303038)`) |
| `inversePrimary` |  | `#bdc2ff` (`Color(0xFFBDC2FF)`) | `#4450ca` (`Color(0xFF4450CA)`) |
| `surfaceTint` |  | `#3541bb` (`Color(0xFF3541BB)`) | `#bdc2ff` (`Color(0xFFBDC2FF)`) |
| `success` | Done, valid (StatusColors) | `#1b6b3a` (`Color(0xFF1B6B3A)`) | `#7fd99a` (`Color(0xFF7FD99A)`) |
| `warning` | Needs a look (StatusColors) | `#8a5300` (`Color(0xFF8A5300)`) | `#ffb95c` (`Color(0xFFFFB95C)`) |

## Readable pairs

| Text | On | Light | Dark |
| --- | --- | --- | --- |
| `onSurface` | `surface` | 16.28:1 | 14.33:1 |
| `onSurface` | `surfaceContainerLow` | 15.49:1 | 13.25:1 |
| `onSurfaceVariant` | `surface` | 8.85:1 | 10.9:1 |
| `onSurfaceVariant` | `surfaceContainerLow` | 8.42:1 | 10.08:1 |
| `primary` | `surface` | 7.61:1 | 10.87:1 |
| `primary` | `surfaceContainerLow` | 7.24:1 | 10.05:1 |
| `onPrimary` | `primary` | 8:1 | 7.69:1 |
| `onSecondaryContainer` | `secondaryContainer` | 4.58:1 | 4.53:1 |
| `error` | `surface` | 6.14:1 | 10.91:1 |
| `error` | `surfaceContainerLow` | 5.85:1 | 10.08:1 |
| `onError` | `error` | 6.46:1 | 7.72:1 |
| `success` | `surface` | 6.22:1 | 10.84:1 |
| `success` | `surfaceContainerLow` | 5.92:1 | 10.02:1 |
| `warning` | `surface` | 6.02:1 | 10.89:1 |
| `warning` | `surfaceContainerLow` | 5.73:1 | 10.07:1 |
| `surface` | `success` | 6.22:1 | 10.84:1 |
| `surface` | `warning` | 6.02:1 | 10.89:1 |
