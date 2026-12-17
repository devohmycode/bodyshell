# Surface effects

The [effect contract](surface-effects.json) defines three reference surfaces, a card, a sidebar and a dialog,
in three materials: opaque, tinted and glass. Each setting has a range, a default and a fallback. Opaque is the
default material and keeps a template's current look. An adapter applies the contract alongside the
[component styles](component-styles.md). Generated projects and registry items need no access to this repository
at runtime.

## Surfaces

A surface paints its fill and text with a [palette pair](component-styles.md#colours-and-state). Its level orders
the layers. The page is level 0, cards and sidebars are level 1 and a dialog is level 2. Every surface keeps a
boundary with what lies below it, either a shadow or a border. A dialog also dims everything behind it.

| Surface | Pair | Level | `shadow` | `borderWidth` | `scrim` |
| --- | --- | --- | --- | --- | --- |
| `card` | `surface` | 1 | `low` | 1 | — |
| `sidebar` | `surface` | 1 | `none` | 1 | — |
| `dialog` | `popup` | 2 | `raised` | 1 | 40 |

These are the defaults. A sidebar runs along the window's edge, so it keeps a border rather than a shadow.

## Materials

| Setting | Unit | Opaque | Tinted | Glass | Fallback |
| --- | --- | --- | --- | --- | --- |
| `opacity` | percent | 100 | 85–97, default 94 | 50–95, default 72 | 100 |
| `blur` | length | 0 | 0 | 8–40, default 24 | 0 |
| `grain` | percent | 0 | 0–5, default 0 | 0–5, default 2 | 0 |

- **Opaque** draws the pair's fill at full strength, with no backdrop work.
- **Tinted** draws the fill at `opacity` and lets the backdrop show through it unblurred. Its high minimum keeps
  sharp shapes behind it faint.
- **Glass** blurs the backdrop by the `blur` radius, then draws the fill over it at `opacity`.

`opacity` is the alpha of the fill. `blur` is the radius of the backdrop blur. `grain` is the opacity of a fixed
monochrome noise drawn over the fill and under the content. It hides banding in a blur. A length unit is the one
of the [component styles](component-styles.md#values-and-units). A material with a single value accepts only that
value.

## Settings

| Setting | Unit | Accepted values | Default | Fallback |
| --- | --- | --- | --- | --- |
| `material` | — | `opaque`, `tinted`, `glass` | `opaque` | `opaque` |
| `shadow` | — | `none`, `low`, `raised` | By surface | `none` |
| `borderWidth` | length | 0–4 | By surface | 1 |
| `borderRole` | — | `border`, `text` | `border` | `text` |
| `scrim` | percent | 20–60 | By surface | 0 |

A request holds any of these settings for one surface, plus `opacity`, `blur` and `grain` within the ranges of its
material. Numbers are integers. Names are case-sensitive. Discard an unknown or invalid setting and use its
default. Keep valid settings beside it. Never interpret a value as CSS, a file, a URL or an expression.

`shadow` selects no shadow, the toolkit's subtle surface shadow or its floating panel shadow, as the component
styles do. `borderRole` paints the edge with the named colour role. `scrim` is the opacity of the black layer
between a dialog and the content behind it. Only a dialog has one.

## Fallbacks

Check these conditions in order. Each condition that holds sets the listed values. A change of material resets
`opacity`, `blur` and `grain` to the new material's defaults where they fall outside its ranges, so an opaque
surface has no blur or grain to draw.

| Condition | Material | When | Result |
| --- | --- | --- | --- |
| `effects-off` | Any | The user turned visual effects off. | `material`: `opaque` |
| `reduced-transparency` | Any | The system asks for reduced transparency. | `material`: `opaque` |
| `high-contrast` | Any | High contrast or forced colours are active. | `material`: `opaque`, `shadow`: `none`, `borderRole`: `text` |
| `no-transparency` | Any | The renderer cannot blend a surface with what lies behind it. | `material`: `opaque`, `scrim`: 0 |
| `no-backdrop-blur` | `glass` | The toolkit, the device or the window cannot blur the backdrop. | `material`: `opaque` |
| `no-grain` | Any | The noise texture is unavailable. | `grain`: 0 |
| `no-shadow` | Any | The toolkit cannot draw a shadow. | `shadow`: `none` |
| `render-failed` | Any | Drawing the material failed. | `material`: `opaque` |

A surface without a shadow keeps a border of at least 1, the `borderWidth` fallback. Without a scrim, mark the
content behind a dialog inactive as the [interaction rules](interactions.md#outcomes-by-interaction) describe.
Keep the names of the conditions that changed a value. A settings preview gives them as the fallback reason.

## Readability

Text on a tinted or glass surface stays readable whatever lies behind it. Check the worst case. Draw the fill at
its opacity over pure black and over pure white, the extremes of a busy background. Then add the grain at full
strength towards black and towards white. A blur cannot be relied on to lift this bound, because a large dark or
light area stays dark or light once blurred.

- Primary text needs `contrast` from the contract, 4.5:1, in the worst case. If it falls short, raise `opacity` to
  the lowest readable value. If that value exceeds the material's maximum, use the opaque material. Either change
  reports `contrast` as the reason.
- Secondary text keeps the `text-muted` role only when it also reaches 4.5:1 in the worst case. Otherwise it takes
  the primary `text` role and stays distinct by size, weight or position.
- An opaque surface keeps the contrast of its pair, which the templates' colour contracts check.

Compute the floor again after a change of theme, palette, material or grain. With the React and Vue palettes,
light and dark, tinted and glass surfaces remain available at every setting in their ranges. The dark Vue
palette raises the default glass opacity to its readable floor.

## Rendering

- **CSS.** Paint the fill with alpha `opacity`. For glass add `backdrop-filter: blur()` with the radius in
  pixels. Draw the grain as a noise layer above the fill and clip blur and grain to the surface's corners.
- **Native toolkits.** An acrylic or vibrancy material can map `opacity` to its tint opacity and keep its own
  blur and noise. Without a backdrop blur, apply `no-backdrop-blur`.
- **Terminals.** Draw opaque surfaces only. Keep the [shell's](tui-shell.md) borders and markers as boundaries.

Only the paint changes between materials. Keep geometry, hit targets, focus and content identical. When a
fallback replaces a surface during a transition, settle on the replacement as the
[motion catalogue](motion.md#interruptions-and-final-states) describes.

## Page, theme and dialog transitions

The React and Vue shells keep a single page host. On a committed path change the new content
appears immediately, starting at 86% opacity and reaching full opacity in 200 ms. Query changes
leave the host alone. If focus fell back to the body, the host receives it without scrolling.
A link, a control or a dialog that still owns focus keeps it.

The page sits behind the window wash and the modal portals. In React, backdrops and panels
share level 50, with the most recent portal last. In Vue both use level 41, so an upper backdrop
also covers the lower panel. Menus opened inside a dialog appear over it. Toasts occupy level 60
in React and 95 in Vue. Each toolkit still owns the focus trap, dismissal and focus return.

A palette change without a modal uses the browser's root crossfade for 200 ms where available.
With a dialog open, apply the palette in place so the field and its selection remain live.
A new page, palette, dialog focus or window resize interrupts the previous effect. Layout
immediately follows the current viewport. Neither transition runs with motion reduced or off.

## React and Vue preferences

Appearance starts with the project's existing surfaces (`auto`). Choose a material to override the
card, sidebar and dialog together. The preview places a sample over stripes so a change in opacity
or blur is visible even on a plain page. The application raises the effective opacity when needed
for contrast. It keeps the requested value in the project's preferences.

The main effects switch controls the window wash, backdrop filters and Glass rendering. Switching
it off keeps the individual settings. High contrast, reduced transparency or missing backdrop
blur support also select an opaque surface and stop the wash. Glass controls keep their layout
and input handlers while the renderer releases its cached pictures. Returning to the original
conditions restores the user's selection.

## Reference page

[reference.html](../scripts/surface-effects/reference.html) shows the card, sidebar and dialog in each material on
a light page, a dark page and a busy background in both appearances, with the React or Vue palette. Its controls cover each setting
within its range and each condition. It checks the browser's support and preferences for blur, transparency and
contrast. Below each scene it lists the resolved values, the worst-case contrast and any fallback reasons. Open the
file directly in a browser. It loads nothing else. Rebuild it after changing the contract, the resolver or a
template palette:

```sh
node scripts/surface-effects/build.mjs
```

## Verification

Run the tests from the repository root with Node.js 22 or later.

```sh
node --test scripts/surface-effects/surfaces.test.mjs
# The template tests import TypeScript directly and need Node.js 22.18 or later.
node --test scripts/test-surface-preferences.mjs
```

They check that every setting has a range, a default and a fallback, that the tables above match the contract and
that invalid settings are discarded. They apply each condition alone and every combination of conditions. Each
surface must stay within its ranges, keep a boundary and keep readable text with the React and Vue palettes. They
also check that the reference page is up to date. Judge fine detail seen through a tinted fill by eye on the page.

The [surface check](../scripts/bench-interactions/README.md#surface-check) captures the actual gallery
in Chromium, Electron and Tauri. Compare each shell with its own opaque view. The window dimensions,
locale, theme and refresh rate can differ across hosts. A translucent control samples the image behind it
and composites the result. A solid control can skip both steps. Disabling GPU acceleration can leave
WebGL available in software, so check the recorded renderer before attributing a cost to the CSS fallback.
After a gallery mounts, a Glass spring may still be settling in the first sample. Look for activity
across the entire observation period to distinguish that work from a continuous redraw.
