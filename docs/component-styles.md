# Component styles

The [style vocabulary](component-styles.json) describes optional changes to four
[windowed controls](gui-components.md). A theme can keep its current palette and
provide no component styles at all. The vocabulary is shared by the adapters.
Generated projects and registry items need no access to this repository at runtime.

## What a style changes

Use the common name as the key, even when the toolkit calls the control something
else. A property targets the named part. A card's padding never changes a button
inside it. A menu keeps its style when rendered in a portal outside its trigger.

| Key | React | Vue | Box receiving the style | Gap | Focus | Secondary text |
| --- | --- | --- | --- | --- | --- | --- |
| `button` | `Button` | `AppButton` | Button face | Icon to label | Button | — |
| `text-field` | `TextField` with `Input` | `TextField` | Input box | Label, box and note | Box once, including focus within | Hint and placeholder |
| `dropdown-menu` | `DropdownMenuContent` | `DropdownMenu` | Popup surface | Item icon to label | Active item | Shortcut and group label |
| `card` | `Card` | `AppCard` | Card, with inset applied once per edge | Header, body and footer | Child controls keep their own rings | Description |

Use the same popup treatment for a context menu sharing the menu surface. Preserve
the trigger's style, submenu placement and selection indicator. A static card
never acquires a tab stop from its style.

## Values and units

The JSON dictionary lists shared keys in `all` and additional keys by component
in `extra`. Names are case-sensitive. Each value is either a listed string or an
integer within both inclusive bounds. One length unit is a CSS pixel on the web,
a device-independent layout unit in a native toolkit. Apply display scaling once.
Use logical edges for both writing directions.

| Property | Accepted values | Effect |
| --- | --- | --- |
| `palette` | `background`, `surface`, `field`, `popup`, `accent` | Set fill and foreground together. |
| `radius` | 0–32 | Round each corner, capped at half the smaller rendered dimension. |
| `paddingInline`, `paddingBlock` | 0–48 each | Inset content at both ends of the corresponding axis. |
| `gap` | 0–32 | Set the spacing between the parts in the table above. |
| `density` | `compact`, `regular`, `comfortable` | Adjust inherited inline padding, block padding and gap by −2, 0 or +2 units, floored at zero. |
| `borderWidth` | 0–4 | Draw inside the box. Zero removes a decorative edge. |
| `borderRole` | `border`, `field-border`, `accent`, `text` | Paint the neutral edge. |
| `shadow` | `none`, `low`, `raised` | Use no shadow, the toolkit's subtle surface shadow or its floating panel shadow. |
| `focusWidth`, `focusOffset` | 1–6 and 0–8 | Set the visible ring thickness and its distance from the edge. |
| `focusRole` | `focus`, `text`, `accent` | Paint the keyboard focus indicator. |
| `secondaryRole` | `text-muted`, `text` | Paint supporting text in the indicated slot. |

Apply the final density once to the toolkit's normal metrics for the selected size.
An explicit spacing value replaces that metric exactly, including zero. Keep the
minimum hit target and enough space for translated labels, zoom, icons and focus.
For controls with fixed heights, grow the box before clipping the content.

## Colours and state

Each entry in `pairs` gives the **fill first, foreground second** for React and Vue.
The contrast checks in the templates list these in the opposite order. The
`roles` table maps individual paint roles. Resolve the names against the current
theme on every palette change. React's CSS `--primary` and Vue's `--accent` both
mean the common accent. React's `--input` is a border. Vue's `--input` is a fill.
The explicit `field` pair gives React an opaque page background. Omitting it
preserves the input's normal transparent or tinted fill.

Preserve the component's hover, pressed, checked, unavailable and destructive
states. Derive their treatments from the active palette. Reserve `danger` for
invalid fields and destructive actions, `success` and `warning` for their named
statuses. Keep a focused invalid field's ring, error edge and explanation together.
Keep the active menu row distinct from a checked item. Follow the
[interaction rules](interactions.md) for a visible cue and a text alternative.

Respect system contrast, transparency and focus requirements after applying the
style. Check text against the composited fill in both appearances. Aim for 4.5:1.
Below 3:1 discard the offending override and use a readable inherited pair.
If an outline would be clipped, draw it inside or use the toolkit's indicator.
If a shadow is unavailable or the background blends into its surroundings, use
a contrasting edge. Keep these adjustments local to the rendered view.

## Existing themes and other toolkits

An omitted style, an empty object or an absent property leaves that level of the
style unchanged. Discard an unknown component or an invalid property at its own
scope. Keep valid siblings. Never interpret a value as CSS, a file, a URL or an
expression. Preserve existing defaults, including React's filled default button
and Vue's outlined default button. Keep legacy palettes and their storage keys
intact. No new key is required in a template manifest or generated colour file.

Use the template's common colour mapping where available. For a field or popup
without its own pair, use the theme's surface and text. For an accent fill use
the toolkit's matching foreground. If it has none, keep a readable surface pair
and use accent on the edge. A missing field edge falls back to border. A missing
focus role falls back to the toolkit focus indicator, then a contrasting outline.
GPUI, GPUI-CE and Slint supply the live accent at runtime. Their success and
warning colours are available by name in the palette outside the common mapping.

In a [terminal](tui-shell.md), use the matching colours for controls that exist.
Keep cell geometry, markers and focus order. Ignore pixel metrics and shadows.
With colours disabled, retain the pointer, check marks, labels and reverse video.

## Example

This partial style map gives a primary action a rounded face, keeps the field
edge visible, compacts menu contents and separates card sections. It contains
only component-local properties. A toolkit adapter consumes the map alongside
the existing theme.

```json
{
  "button": { "palette": "accent", "radius": 8, "gap": 6, "focusWidth": 3, "focusRole": "focus" },
  "text-field": { "palette": "field", "borderRole": "field-border", "borderWidth": 1, "focusOffset": 2 },
  "dropdown-menu": { "palette": "popup", "density": "compact", "paddingBlock": 6, "shadow": "raised" },
  "card": { "palette": "surface", "paddingInline": 16, "gap": 12, "secondaryRole": "text-muted" }
}
```

## Editing styles in Appearance

React and Vue let users preview the normal, hovered, focused, disabled and invalid states.
The editor holds a draft. Cancel discards it and Apply saves it in this project's preferences.
Reset one property to inherit it again, reset the selected component or clear all overrides
to return to the theme. A blocked storage write leaves the applied styles active for the session.

## Exchanging styles between apps

Export styles saves the editor's current styles as `component-styles.json`. Import styles reads
such a file, made by the same stack or another one, into the draft. The preview shows the result
and nothing is saved until Apply. Cancel or Escape discards it. The file looks like this:

```json
{
  "format": "component-styles",
  "version": 1,
  "styles": { "global": { "radius": 12 }, "components": { "button": { "palette": "accent" } } },
  "stack": { "name": "react", "settings": { "lightTheme": null, "darkTheme": "catppuccin-latte" } }
}
```

`styles` holds the shared vocabulary in the same shape as the preferences above. Every stack
reads it, so a file can go from React to Vue and back without losing a common value. `stack`
holds settings that only one stack understands: React's light and dark theme ids, and Vue's
`folderIcons` and `fileIcons`. An app applies them only when `name` is its own stack, after it
checks each one. Otherwise it lists their names as settings for another app.

An import replaces the draft's styles. It is refused whole, and the draft and preferences stay as
they were, when:

- the file is over 64 KB or not JSON;
- `format` is not `component-styles` or `version` is not a whole number from 1 upwards;
- the version is newer than the app's;
- `styles` is missing or is not an object;
- `global`, `components`, a known component or `stack` is present but is not an object;
- objects nest more than five levels deep;
- a name or a value anywhere contains code or a reference to another resource. This covers `<script`,
  `javascript:`, `vbscript:`, `url(`, `@import`, `expression(`, `http:`, `https:`, `data:`, `file:` and `//`.
  It also covers a name that only scripts use: `script`, `javascript`, `expression`, `import` or
  one starting with `on`.

Anything else that is not in the vocabulary is ignored at its own scope: an unknown top-level
key, an unknown component, a property a component does not take, a value out of range or a
stack setting that is not valid here. Valid siblings are kept. The editor lists each ignored
entry by its path, such as `styles.components.button.radius`, before the user applies the
draft. The file is only parsed as JSON and compared with fixed lists. Nothing in it is ever
interpreted as CSS, a URL, a file or code.

Run `node --test scripts/test-style-exchange.mjs` with Node 22.18 or later from the repository root.
It sends a file from React to Vue and back, and checks that both stacks refuse and ignore the same entries.

## Resolving styles in a web project

The [React resolver](../templates/react/src/theme/componentStyles.ts) and
[Vue resolver](../templates/vue/src/appearance/componentStyles.ts) export the same functions.
The app's existing preferences hold an optional `componentStyles` object. Its `global` property
is a single style. Its `components` property is a map like the example above. For example, to
round all four controls but keep buttons square, use the following preferences.

```ts
const componentStyles = { global: { radius: 12 }, components: { button: { radius: 0 } } }
// React
setPreference("componentStyles", componentStyles)
// Vue
useAppearanceStore().state.componentStyles = componentStyles
```

The native component CSS supplies missing defaults. For a pure lookup, pass explicit defaults
to `resolveComponentStyle(name, { defaults, theme, preferences })`. Each valid property replaces
only that property in earlier layers. The active React theme supplies its optional
`componentStyles` map. Vue selects a map from `themeStyles` in the appearance defaults.
Global preferences follow the theme, then component exceptions. Delete an exception and pass
the updated preferences to restore inheritance. An empty object restores the theme.

Both template manifests include the secondary text roles on field, card and popup backgrounds.
Run `create-bodyshell tokens --check` from the repository root to check both colour schemes.
Ratios below 4.5:1 produce a warning and ratios below 3:1 fail, even if a rounded value would
reach the threshold. In Chromium, the gallery tests load older preferences at 200% CSS zoom
and check keyboard focus in normal, increased contrast and forced colour modes.

The application checks the active palette before painting a pair. It drops a pair below 3:1
and keeps the most recent readable pair. Forced colours or increased contrast take precedence
over colour, edge, shadow and focus preferences without writing those changes back to storage.
The optional layer belongs to the generated application. An individual registry item keeps
its own styles when installed outside the application.

Run `node --test scripts/test-component-styles.mjs` with Node 22.18 or later from the repository root.
The tests check the example, accepted ranges, role and pair mappings, and
compatibility with the templates' existing colour contracts.
