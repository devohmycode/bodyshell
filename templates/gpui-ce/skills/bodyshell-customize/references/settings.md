# Settings: `settings.toml`

The person's settings, the same as in Settings > Appearance. Change those an agent may with `settings_set`; `null` puts a
setting back to its default.

| Setting | Values | Default |
| --- | --- | --- |
| `language` | `en`, `fr` | the system's when it is one of them, else `en` |
| `theme` | `system`, `light`, `dark`, `black`, or `null` for the theme's own | `null` |
| `accent_color` | `#RRGGBB`, or `""` for the theme's own | `""` |
| `backdrop` | `mica`, `micaalt`, `acrylic`, `solid`, or `null` for the theme's own | `null` |
| `glass` | `true`, `false`, or `null` for the theme's own | `null` |
| `card_glass` | `true`, `false`, or `null` for the theme's own | `null` |
| `window_tint` | 60 to 100: how much the window's tint hides its material; `null` for the theme's | `null` |
| `provider_colors` | `true`, `false`, or `null` for the theme's own | `null` |
| `prompt_frost` | `true`, `false`, or `null` for the theme's own | `null` |
| `animations` | `system`, `on`, `off`, or `null` for the theme's own | `null` |
| `font` | an installed font family, or `null` for the look's own | `null` |
| `font_scale` | `75` to `175` (percent of the 13 px default), or `null` for the theme's own | `null` |
| `sidebar_collapsed` | `true`, `false`: the navigation pane folded to its icons | `false` |

Example: `{ "values": { "theme": "dark", "accent_color": "#5FCB9A" }, "summary": "Dark theme with a mint accent" }`.

The look's shapes are not settings here: set them as tokens (`theme_patch`). The person's own shape choices in Appearance
(`[style]` in the file) come over the tokens; `theme_patch` clears one when your token would be hidden by it. Whether
HTML artifacts may reach the web (`artifact_cdns`) and how long notifications stay (`toast_seconds`, `toasts_stay`)
stay the person's choice and cannot be changed here.
