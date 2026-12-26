# Themes

A theme changes colours of the palette, and if it wants the shapes, fonts and details of the look, over Graphite,
the built-in look. Choose one in **Appearance › Theme › Look**: the themes of the library come built into the app (Verre
teinté, Vice City, Nord, Catppuccin, Rosé Pine, Dracula, Gruvbox, Solarized, Tokyo Night, Everforest, Kanagawa,
One, Ayu, GitHub, Night Owl, Nightfox, Oxocarbon: `assets/themes/`), and a theme folder of your own adds one without
building the application again. That card's "Open" button shows where theme folders go:

| System | Themes folder |
|---|---|
| Windows | `%APPDATA%\bodyshell-gpui-ce\themes\` |
| Linux | `~/.config/bodyshell-gpui-ce/themes/` |
| macOS | `~/Library/Application Support/bodyshell-gpui-ce/themes/` |

```
themes\
  Nord\
    theme.toml
```

A folder named as a theme of the library (`Nord`, `Verre teinté` ...) takes its place: to change a theme of the
library, copy its file from `assets/themes/` as `theme.toml` into such a folder. After editing the file, the card's
"Reload" button reads the theme in use again.

What the user sets in **Appearance** comes over the theme folder (see [Over the theme: Appearance](#over-the-theme-appearance)).

## Colours: `[dark]`, `[light]`, `[black]`

Up to three tables: `[dark]` and `[light]` for the dark and light themes (one is enough), and `[black]` for the pure
black (OLED) theme, which takes `[dark]` first and then its own table over it. Each key is a colour of the palette,
each value is written `#RRGGBB` or `#RRGGBBAA`. A colour left out keeps the application's.

```toml
[dark]
accent = "#88C0D0"
accent_text = "#2E3440"
window_bg = "#2E3440"
content_bg = "#3B4252"
text = "#ECEFF4"
text_secondary = "#D8DEE9"
selection = "#88C0D033"
selection_border = "#88C0D0"

[light]
accent = "#5E81AC"

[black]
border = "#FFFFFF33"
```

The keys: `window_bg`, `window_opaque`, `titlebar_bg`, `sidebar_bg`, `content_bg`, `card_bg`, `bar_bg`, `tile_bg`,
`tile_hover`, `border`, `divider`, `text`, `text_secondary`, `text_tertiary`, `accent`, `accent_text`, `hover`,
`pressed`, `selection`, `selection_border`, `tab_active`, `danger`, `info`, `success`, `warning`, `primary_bg`,
`primary_text`, `secondary_bg`, `secondary_hover`, `destructive_bg`, `field_bg`, `field_edge`, `switch_track`,
`menu_tint`, `island_tint`, `scrim`, `shadow`, `island_shadow`. The **Palette colours** card (Appearance ›
Theme › Fine settings) shows them with their current colour.

- `window_bg` is the window's glass, laid over the system's material. Its opacity gives way to **Appearance › Window ›
  Window tint** when one is chosen (`window_tint`): the folder's colour stays, only its opacity changes.
- `window_opaque` is the window when nothing shows through it (the Solid material, a system without materials). Left
  out, it is `window_bg` made opaque.
- `menu_tint` and `island_tint` are the tints of the two glasses (menus and the dialog, islands): keep them
  translucent so the blur shows through.
- `shadow` is the shadow under menus and the dialog, `island_shadow` the one under islands.

An unknown key or a value that cannot be read is left out, and the log says which (`RUST_LOG=warn`, the default
level).

With Acrylic or Mica as the material, the backgrounds stay partly translucent; choose **Appearance › Window › Window
material › Solid** to see a theme's backgrounds as they are written.

## Faint colours are raised

A theme may have texts too faint to be read, or edges too faint to be seen. When it is worn, those colours, and only
those, are brought up to the contrast they need on the window and on the cards (`src/legible.rs`); the file does not
change:

| Colours | Contrast | How they are raised |
|---|---|---|
| `text` | 4.5:1 | closer to white in the dark, to black in the light |
| `text_secondary`, `text_tertiary` | 4.5:1 | less transparent, then closer to `text` |
| `field_edge`, `switch_track` | 3:1 | the same |
| `danger`, `info`, `success`, `warning` | 4.5:1, as the ink of a badge over 16 % of itself | as `text`: they keep their hue |

Where the desktop shows through the window, the texts must keep 3:1 and the edges 2.5:1 over the worst one (white in the
dark, black in the light). That is worked out for a tint of 80 %, or for `window_bg`'s own opacity when it is lower: a
tint set lighter than that, here or in Appearance, lets the contrast fall. The colours of the user layer
(`custom/`) are laid as they are written.

## Shapes, fonts and details: `[style]`

An optional `[style]` table changes the look's style (Graphite's by default). A key left out keeps the built-in
value; a number outside its range is left out like an unknown key, and the log says so.

| Key | Built-in | Range | Effect |
|---|---|---|---|
| `theme` | `"system"` | `system`, `light`, `dark`, `black` | Light, dark, pure black (OLED), or follow the system |
| `backdrop` | `"acrylic"` | `mica`, `micaalt`, `acrylic`, `solid` | Window material on Windows 11 22H2+ (Mica, Mica Alt, Acrylic, or Solid) |
| `window_tint` | *(from `window_bg`)* | 60 to 100 | Window tint opacity in percent (60 lets the most through, and less counts as 60); unset keeps `window_bg`'s own alpha |
| `glass` | `true` | | Whether menus, lists, dialogs and islands blur what is under them |
| `card_glass` | `false` | | Whether cards on the page blur what is under them |
| `animations` | `"system"` | `system`, `on`, `off` | Whether animations run (or follow the system's preference) |
| `font_scale` | `100` | 75 to 175 | Text size in percent of the 13 px default |
| `provider_colors` | `true` | | Whether providers and agents wear their own colours |
| `prompt_frost` | `false` | | Whether frost grows from the corners of the prompt input |
| `font` | `"Instrument Sans"` | | The interface's font, when none is chosen in **Appearance › Text › Font** |
| `mono` | `"JetBrains Mono"` | | The font of code, paths and figures; `"system"` takes the system's (Consolas, Menlo, DejaVu Sans Mono) |
| `radius` | `16` | 0 to 40 | Corners of cards, islands and the page's card (px) |
| `radius_small` | `10` | 0 to 40 | Corners of buttons, fields, rows and menus |
| `radius_dialog` | `22` | 0 to 40 | Corners of the dialog |
| `smoothing` | `0.6` | 0 to 1 | Corner smoothing, from 0 (circular) to 1 (very soft squircles) |
| `page_card` | `false` | | `true`: the page in a card, with 4 px of window round it; `false`: resting on the glass |
| `sheen` | `true` | | A one-pixel line of light along the top of glass panels and cards |
| `blur_menu` | `20` | 0 to 64 | How far menus, lists and the dialog blur what is under them (px) |
| `blur_island` | `24` | 0 to 64 | The same for islands |
| `menu_depth` | `[14, 44, -4]` | each -64 to 128 | The shadow under menus and the dialog: its drop, blur (0 or more) and spread (px) |
| `island_depth` | `[6, 18, -6]` | each -64 to 128 | The shadow under islands |
| `title_font` | `""` | | Optional display font family for page titles (empty inherits `font`) |
| `title_size` | `30` | 16 to 48 | The size of page titles (px) |
| `title_weight` | `700` | 100 to 900 | Their weight |
| `title_tracking` | `-0.45` | -3 to 3 | Their letter spacing (px; below 0 draws the letters closer) |
| `nav_selected` | `"accent"` | | How the navigation pane marks the page open: `"accent"` (in the accent, a little heavier) or `"text"` |
| `accent_button` | `"wash"` | | The "Accent" button: `"wash"` (a wash of the accent) or `"solid"` (filled with it) |
| `row_height` | `28` | 20 to 44 | Rows of menus and of the navigation pane (px) |
| `titlebar_height` | `40` | 28 to 64 | The title bar (px) |
| `sidebar_width` | `224` | 160 to 360 | The navigation pane, when it is open (px) |
| `page_padding` | `32` | 8 to 72 | The room at the left and right of the page's text (px) |

The built-in fonts are Instrument Sans, JetBrains Mono, Geist, Barlow and Barlow Condensed; any other must be
installed on the computer.

```toml
[style]
font = "Barlow"
title_font = "Barlow Condensed"
radius = 14
radius_small = 9
title_size = 34
title_weight = 700
```

## Background gradients: `[gradient]`

An optional `[gradient]` table paints a smooth 2- or 3-stop GPU linear gradient across the window background (skipped
in pure black OLED mode). `angle` is in CSS degrees (`135` by default: top-left to bottom-right); `dark` and `light`
each take an array of two or three `#RRGGBB` / `#RRGGBBAA` colours.

```toml
[gradient]
angle = 132
dark = ["#1A0B47", "#481749", "#693615"]
light = ["#E6D6F7", "#F6D9E7", "#FCE5CE"]
```

The **Vice City** theme of the library (`assets/themes/vice-city.toml`) combines a 3-stop sunset gradient with Barlow,
Barlow Condensed page titles, and translucent plum glass surfaces.

## Over the theme: Appearance

Every appearance setting (App theme, Window material, Window tint, Frosted glass, Glass cards, Animations, Shapes
and details, Layout, Font, Code font, Text size, Page titles) follows the active theme until you change it in
**Appearance**. Your overrides are kept in `settings.toml` (top-level keys for the appearance preferences, and the
`[style]` table for shapes and layout), and each control has a reset button or "Theme's (…)" choice that goes back
to the theme's value. Changing the corner radius there scales the small and the dialog corners in the theme's
proportions. "Restore the default appearance" asks first, then clears them all (the language and the folded pane
stay).

So a value comes from, in order: the built-in look, then the theme's `[style]`, then the user's settings. An accent
chosen in **Appearance › Theme › Accent colour** stays: a theme does not lay its `accent`, `accent_text`, `primary_bg`,
`primary_text`, `selection` or `selection_border` over it.

## Examples

The themes of the library are examples: [`assets/themes/nord.toml`](../assets/themes/nord.toml) holds Nord in dark
and light, [`tinted-glass.toml`](../assets/themes/tinted-glass.toml) every colour of a theme in all three tables.

## In the code

`src/themes.rs` holds the library (`BUILT_IN`, the files of `assets/themes/` built in with `include_str!`), finds
the theme chosen (a user's folder first, then the library), reads it (`load`, `parse_colors`, `parse_style`) and lays its colours on the palette
(`apply`, which then raises the faint ones), called by `Palette::for_window` in `src/theme.rs`. `theme::merge_style` puts the folder's style and the
user's (`theme::StyleOverrides`, from `settings.rs`) together; `theme::style()` gives the result, and `theme::radius()`,
`theme::row_h()`, `theme::nav_width()` and the like read it. To make a new colour of `Palette` settable by a theme,
add its name to `COLOR_KEYS` and to `field` in `src/themes.rs`; for a new style key, a field in `Style` and in
`StyleOverrides`, its name in `STYLE_KEYS`, and its reading in `parse_style`.
