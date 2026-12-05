# Theme folders

A theme folder replaces colours of the palette without recompiling the application. It is chosen in
**Appearance > Theme folder**; the "Open" button of that card shows where they are kept:

| System | Themes folder |
|---|---|
| Windows | `%APPDATA%\bodyshell\themes\` |
| Linux | `~/.config/bodyshell/themes/` |
| macOS | `~/Library/Application Support/bodyshell/themes/` |

```
themes\
  Nord\
    theme.toml
```

## Colours: `theme.toml`

Two tables, `[dark]` and `[light]`, for the dark theme and the light theme (one is enough). Each key is a colour of
the palette, each value is written `#RRGGBB` or `#RRGGBBAA`. A colour left out keeps the application's. The black
(OLED) theme uses the `[dark]` table.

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
```

The keys: `window_bg`, `titlebar_bg`, `sidebar_bg`, `content_bg`, `card_bg`, `bar_bg`, `tile_bg`, `tile_hover`,
`border`, `divider`, `text`, `text_secondary`, `text_tertiary`, `accent`, `accent_text`, `hover`, `pressed`,
`selection`, `selection_border`, `tab_active`, `danger`, `success`, `warning`. The **Appearance > Palette colours**
card shows them with their current colour.

An unknown key or a value that cannot be read is ignored, and the log says which (`RUST_LOG=warn`, the default
level).

With Mica or Acrylic as the material, backgrounds stay partly translucent; choose
**Appearance > Window material > Solid** to see a theme's backgrounds as they are written.

After a change to the file, the "Reload" button of the card reads the current theme again.

## Example

[`docs/themes/Nord`](themes/Nord/theme.toml) holds Nord in dark and in light. Copy the `Nord` folder into the themes
folder, then choose it.

## In the code

`src/themes.rs` reads the folder (`load`, `parse_colors`) and lays its colours on the palette (`apply`), called by
`Palette::for_window` in `src/theme.rs`. For a new colour of `Palette` to be settable by a theme, add its name to
`COLOR_KEYS` and to `field` in `src/themes.rs`.
