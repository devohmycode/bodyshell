# Textarea

Several lines of text that grow with what is typed up to a cap and then scroll, with the text field's label, hint and error.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/textarea.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/context_menu.luau`
- `ui/ds/editor_menu.luau`
- `ui/ds/field.luau`
- `ui/ds/menu_at.luau`
- `ui/ds/selection_menu.luau`
- `ui/ds/text_area.luau`
- the components it uses: [dropdown-menu](dropdown-menu.md)
- 7 texts in `ui/locales/en.json`
- 7 texts in `ui/locales/fr.json`
- `TextArea = require("@self/text_area"),` in `ui/ds/components.luau`

## Example

From `ui/pages/text_area.luau`, line 22:

```lua
kit.block(
	ui.t("gallery.pages.text_area.grows.block"),
	ui.row {
		gap = "$space.6",
		items = "start",
		flex_wrap = true,
		TextArea {
			value = notes,
			label = ui.t("gallery.pages.text_area.grows.notes"),
			placeholder = ui.t("gallery.pages.text_area.grows.notes_placeholder"),
			hint = ui.t("gallery.pages.text_area.grows.notes_hint"),
			rows = 3,
			max_rows = 8,
		},
		TextArea {
			value = bad,
			label = ui.t("gallery.pages.text_area.grows.description"),
			rows = 2,
			error = function()
				return if bad:get() == "" then ui.t("gallery.pages.text_area.grows.description_error"):get() else nil
			end,
		},
	}
),
```
