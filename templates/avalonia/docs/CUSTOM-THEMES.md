# Custom themes

Bodyshell's own colours can be replaced with a `theme.json` file in the folder that holds `settings.json`:

- Windows: `%APPDATA%\Bodyshell\theme.json`
- Linux: `~/.config/Bodyshell/theme.json`
- macOS: `~/Library/Application Support/Bodyshell/theme.json`
- With `BODYSHELL_DATA_DIR` set: `theme.json` in that folder

```jsonc
{
  "dark": {
    "page": "#101820",          // window background
    "surface": "#18222C",       // cards and the navigation pane
    "surfaceAlt": "#22303C",    // badges, small buttons, preview boxes
    "border": "#1CFFFFFF",      // card and control outlines
    "text": "#E8E4D8",
    "textSecondary": "#A8B0B8", // hints and captions
    "danger": "#F09595",
    "success": "#5DCAA5",
    "warning": "#EF9F27"
  },
  "light": {
    "page": "#F4F6F8"
  }
}
```

- `dark` and `light` are both optional, and so is every colour in them. Anything left out keeps Bodyshell's colour.
- Colours are `#RRGGBB` or `#AARRGGBB`. Unknown names and other values are ignored and written to the log, and so is
  a file with no usable colour (for example `"Dark"` with a capital D) or one over 64 KB.
- The accent colour, corner radius and light/dark choice stay in the **Apparence** page.
- Bodyshell reads the file when it starts and whenever a setting is saved. Restart Bodyshell, or change any setting, after
  editing it. Deleting the file brings the built-in colours back.

Keep `text` and `textSecondary` readable on `page`, `surface` and `surfaceAlt`: they are drawn on all three.

Keep `dark` colours dark and `light` colours light. In Bodyshell's default Soft style, text boxes,
drop-downs, check boxes, menus and tooltips come from Avalonia's Fluent theme and keep its standard
light/dark look; they do not follow `theme.json`. Plain buttons use `surface` for their normal background
and `surfaceAlt` on hover. Under the Material You style,
text boxes, drop-downs and check boxes follow the dynamic tonal surface colors and corner radii
from `theme.json` and the accent colour. A white `page` in the `dark` variant would put white-on-white
controls on it.

## Ready-to-use example

[`themes/nord.json`](themes/nord.json) adapts the Nord palette (MIT, Sven Greb) to the app's surface, text and status
colours. Copy it as `theme.json` into the data folder, then start the app or change any setting. It is an
application-specific adaptation made by Filee, not an official port.

Deleting `theme.json` brings the built-in colours back. The accent and the other appearance settings stay as chosen
on the **Apparence** page.
