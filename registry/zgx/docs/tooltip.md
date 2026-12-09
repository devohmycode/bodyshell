# Tooltip

A short text about a control, in the theme's look, shown as the pointer rests on it after a short delay and hidden by any key; its words may follow a state or the locale.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/tooltip.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/hover_card.luau`
- `ui/ds/icon_button.luau`
- `ui/ds/tooltip.luau`
- `Tooltip = require("@self/tooltip"),` in `ui/ds/components.luau`
- `-- What shows as the pointer rests on something: every node tooltip's` in `ui/ds/components.luau`
- `-- frame (`HoverCard.Card`, `HoverCard.Tip`).` in `ui/ds/components.luau`
- `HoverCard = require("@self/hover_card"),` in `ui/ds/components.luau`
- `-- An icon alone, its label its tooltip.` in `ui/ds/components.luau`
- `IconButton = require("@self/icon_button").IconButton,` in `ui/ds/components.luau`

## Example

From `ui/pages/overlays.luau`, line 53:

```lua
kit.block(
	ui.t("gallery.pages.overlays.tooltips.block"),
	kit.row(
		Button { ui.t("gallery.pages.overlays.tooltips.button"), tone = "secondary", tooltip = Tooltip { ui.t("gallery.pages.overlays.tooltips.tip") } },
		IconButton { icon = "settings", label = ui.t("gallery.pages.overlays.tooltips.icon") }
	)
),
```
