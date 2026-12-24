# Design tokens: `theme/tokens.json`

The look's shapes, fonts and colours are design tokens in the Design Tokens Community Group format (DTCG 2025.10).

- `theme/tokens.json` holds the shapes and fonts, and the colours of both modes.
- `theme/tokens.dark.json` and `theme/tokens.light.json` hold colours for one mode only, over the shared ones.

Change them with `theme_patch`: a JSON merge patch (RFC 7396) of one file. An object merges key by key, `null` removes a
key, anything else replaces it.

## The format

A token is an object with a `$value` and a `$type`, its own or one of its groups'. Groups nest, and a token's name is
its path joined by dots:

```json
{
  "$schema": "https://www.designtokens.org/schemas/2025.10/format.json",
  "radius": {
    "$type": "dimension",
    "base": { "$value": { "value": 12, "unit": "px" } },
    "small": { "$value": { "value": 8, "unit": "px" } }
  }
}
```

Here `radius.base` and `radius.small` are dimensions. A value may refer to another token, `"{palette.amber}"`, in the
same file or, from a mode file, in the shared one. Tokens the app does not use may exist only to be referred to (a
palette of your own, say). `$extends` and `$ref` are not supported.

## Shapes and fonts (in `tokens.json` only)

| Token | `$type` | Bounds | Changes |
| --- | --- | --- | --- |
| `appearance.theme` | `string` | `system`, `light`, `dark`, `black` | Light, dark, pure black (OLED), or follow the system |
| `window.backdrop` | `string` | `mica`, `micaalt`, `acrylic`, `solid` | Window material (Windows 11): Mica, Mica Alt, Acrylic, or Solid |
| `window.tint` | `number` | 0 to 100 | Window tint opacity in percent (60 lets the most through, and less counts as 60) |
| `glass.enabled` | `boolean` | | Whether menus, dialogs and islands blur what is under them |
| `glass.cards` | `boolean` | | Whether cards on the page blur what is under them |
| `motion.animations` | `string` | `system`, `on`, `off` | Whether animations run |
| `font.scale` | `number` | 75 to 175 | Text size in percent of the 13 px default |
| `providers.colors` | `boolean` | | Whether providers and agents wear their own colours |
| `composer.frost` | `boolean` | | Whether frost grows from the corners of the prompt input |
| `font.body` | `fontFamily` | | The interface's font: an installed family, or `Instrument Sans` (built in) |
| `font.mono` | `fontFamily` | | Code, paths and figures; `system` for the system's own |
| `radius.base` | `dimension` | 0 to 40 px | Corner of cards and islands; the small and dialog corners follow in proportion unless set |
| `radius.small` | `dimension` | 0 to 40 px | Corner of buttons, fields, rows, menus |
| `radius.dialog` | `dimension` | 0 to 40 px | Corner of a dialog |
| `corner.smoothing` | `number` | 0 to 1 | How far corners are smoothed into squircles |
| `surface.pageCard` | `boolean` | | The page in a card set into the window, or resting on the glass |
| `surface.sheen` | `boolean` | | A thin line of light along the top of glass panels |
| `glass.blur.menu` | `dimension` | 0 to 64 px | How far menus, lists and dialogs blur what is under them |
| `glass.blur.island` | `dimension` | 0 to 64 px | How far islands blur what is under them |
| `shadow.menu` | `shadow` | -64 to 128 px | Shadow under a menu or a dialog |
| `shadow.island` | `shadow` | -64 to 128 px | Shadow under an island |
| `title.font` | `fontFamily` | | A page title's font family (defaults to `font.body`) |
| `title.size` | `dimension` | 16 to 48 px | A page title's size |
| `title.weight` | `fontWeight` | 100 to 900 | A page title's weight (a number or `bold`, `semi-bold` …) |
| `title.tracking` | `dimension` | -3 to 3 px | Room between a page title's letters |
| `nav.selected` | `string` | `accent`, `text` | How the pane marks the page shown |
| `button.accent` | `string` | `wash`, `solid` | How the Accent button is filled |
| `size.row` | `dimension` | 20 to 44 px | Height of a row (pane, menus, lists) |
| `size.titlebar` | `dimension` | 28 to 64 px | Height of the title bar |
| `size.sidebar` | `dimension` | 160 to 360 px | Width of the open navigation pane |
| `space.page` | `dimension` | 8 to 72 px | Room at the left and right of the page |

`boolean` and `string` are not DTCG types: Bodyshell uses them for its few on/off and named choices.

Values:

- **dimension**: `{ "value": 12, "unit": "px" }` or `"unit": "rem"` (1 rem is the app's text size, about 14.9 px at the
  normal size).
- **number**: a number. **boolean**: `true` or `false`. **string**: one of the choices.
- **fontFamily**: a name, or a list of names (only the first is used).
- **fontWeight**: 1 to 1000, or `thin`, `extra-light`, `light`, `normal`, `medium`, `semi-bold`, `bold`, `extra-bold`,
  `black`.
- **shadow**: `{ "color": …, "offsetX": dim, "offsetY": dim, "blur": dim, "spread": dim }`. The app draws `offsetY`,
  `blur` and `spread`; the shadow's colour is `color.shadow` (menus) or `color.island_shadow` (islands).

## Colours

A colour token is `color.<name>`, with the palette's names split at `_`: `color.window.bg` is `window_bg`,
`color.text.secondary` is `text_secondary`. A name that is also a group is written with `$root`, DTCG's name for a
group's own token: `color.accent.$root` beside `color.accent.text`. `color.text.primary` is the main text. `ui_describe`
lists every colour by its token with its current value in each mode.

```json
{
  "color": {
    "$type": "color",
    "accent": {
      "$root": { "$value": { "colorSpace": "srgb", "components": [0.37, 0.8, 0.6], "hex": "#5ecc99" } },
      "text": { "$value": { "colorSpace": "srgb", "components": [0.05, 0.1, 0.08] } }
    },
    "window": { "bg": { "$value": { "colorSpace": "srgb", "components": [0.03, 0.15, 0.16], "alpha": 0.78 } } }
  }
}
```

A colour value is `{ "colorSpace": "srgb", "components": [r, g, b], "alpha": a, "hex": "#rrggbb" }`: components from 0
to 1, `alpha` from 0 (clear) to 1 (opaque, the default), `hex` optional (6 digits). `hsl` works too (hue 0 to 360,
saturation and lightness 0 to 100); any other space needs its `hex`, which is used instead.

What to know about the palette:

- `window_bg` is the glass's tint over the desktop: keep it partly clear (alpha about 0.7 to 0.85) so the glass shows.
  The window's solid colour, where nothing shows through, is `window_opaque`; set alone, `window_bg` brings it.
- `text`, `text_secondary` and `text_tertiary` are the inks; `primary_bg` with `primary_text` the main button.
- `field_edge` is the edge of fields, lists, check boxes and round options, `switch_track` the track of a switch that is
  off: keep them at 3:1 or more on the window. A theme's faint colours are raised when it is worn; those of
  `tokens.json` are laid as you write them.
- `accent` is the colour of selections, switches and the Accent button; `accent_text` is the ink drawn on it. If the
  person chose their own accent in Appearance, `theme_patch` clears it when you set `color.accent` (and says so).
- Put a colour in `tokens.json` only when it suits both the dark and the light glass; otherwise give each mode its own in
  `tokens.dark.json` and `tokens.light.json`.

## Checks

A change is refused when a token is invalid (unknown type, out of bounds, a reference to nothing) or when the main text
would be unreadable on the window (contrast below 3:1). Below 4.5:1 for the main text, and below 3:1 for the secondary
text or the main button's label, the change is applied with a warning, and undoes itself after 15 seconds unless the
person keeps it.

## Examples

Squarer, quieter: `{ "radius": { "$type": "dimension", "base": { "$value": { "value": 6, "unit": "px" } } }, "corner": { "smoothing": { "$type": "number", "$value": 0 } }, "surface": { "sheen": { "$type": "boolean", "$value": false } } }`

A denser pane: `{ "size": { "$type": "dimension", "row": { "$value": { "value": 24, "unit": "px" } }, "sidebar": { "$value": { "value": 200, "unit": "px" } } } }`

Remove a token: `{ "radius": { "small": null } }`
