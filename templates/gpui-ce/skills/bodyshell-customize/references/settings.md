# Settings: `settings.toml`

The person's settings, the same as in Settings > Appearance. Change those an agent may with `settings_set`; `null` puts a
setting back to its default.

| Setting | Values | Default |
| --- | --- | --- |
| `language` | `en`, `fr` | `en` |
| `theme` | `system`, `light`, `dark`, `black` (pure black, for OLED screens) | `system` |
| `accent_color` | `#RRGGBB`, or `""` for the theme's own | `""` |
| `backdrop` | `mica`, `micaalt`, `acrylic`, `solid` (Windows 11's window materials) | `acrylic` |
| `glass` | `true`, `false`: menus, dialogs and islands blur what is under them | `true` |
| `card_glass` | `true`, `false`: the cards on the page blur what is under them | `false` |
| `window_tint` | 0 to 100: how much the window's tint hides its material; `null` for the theme's | `null` |
| `provider_colors` | `true`, `false`: providers and agents wear their colours | `true` |
| `prompt_frost` | `true`, `false`: frost grows from the corners of the field where a prompt is written | `false` |
| `animations` | `system`, `on`, `off` | `system` |
| `font` | an installed font family, or `null` for the look's own | `null` |
| `font_scale` | `87`, `93`, `100`, `112` (percent of the normal text size) | `100` |
| `sidebar_collapsed` | `true`, `false`: the navigation pane folded to its icons | `false` |

Example: `{ "values": { "theme": "dark", "accent_color": "#5FCB9A" }, "summary": "Dark theme with a mint accent" }`.

The look's shapes are not settings here: set them as tokens (`theme_patch`). The person's own shape choices in Appearance
(`[style]` in the file) come over the tokens; `theme_patch` clears one when your token would be hidden by it. Whether
HTML artifacts may reach the web (`artifact_cdns`) stays the person's choice and cannot be changed here.
