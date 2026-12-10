# Select

One choice from a drop-down list: a field-shaped button showing the chosen option, opening the options as a menu, with a label, hint and error.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/select.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/agent_look.luau`
- `ui/ds/context_menu.luau`
- `ui/ds/editor_menu.luau`
- `ui/ds/field.luau`
- `ui/ds/mark.luau`
- `ui/ds/menu_at.luau`
- `ui/ds/registry_mark.luau`
- `ui/ds/select.luau`
- `ui/ds/selection_menu.luau`
- the components it uses: [dropdown-menu](dropdown-menu.md)
- 7 texts in `ui/locales/en.json`
- 7 texts in `ui/locales/fr.json`
- `Select = require("@self/select"),` in `ui/ds/components.luau`

## Example

From `ui/pages/choices.luau`, line 28:

```lua
kit.block(
	ui.t("gallery.pages.choices.blocks.select"),
	ui.row {
		gap = "$space.6",
		items = "start",
		flex_wrap = true,
		Select {
			value = appearance,
			label = ui.t("gallery.pages.choices.appearance.label"),
			options = {
				{ value = "system", label = ui.t("gallery.pages.choices.appearance.system"), icon = "monitor" },
				{ value = "light", label = ui.t("gallery.pages.choices.appearance.light"), icon = "global" },
				{ value = "dark", label = ui.t("gallery.pages.choices.appearance.dark"), icon = "moon" },
			},
		},
		Select {
			value = editor,
			label = ui.t("gallery.pages.choices.editor.label"),
			placeholder = ui.t("gallery.pages.choices.editor.placeholder"),
			hint = ui.t("gallery.pages.choices.editor.hint"),
			-- (Editor names are data, the same in every language.)
			options = {
				{ value = "zed", label = "Zed" },
				{ value = "cursor", label = "Cursor" },
				{ value = "code", label = "VS Code" },
				{ value = "xcode", label = "Xcode", disabled = true },
			},
		},
		Select {
			value = merge,
			label = ui.t("gallery.pages.choices.merge.label"),
			w = 280,
			options = {
				{ value = "merge", label = ui.t("gallery.pages.choices.merge.commit.label"), description = ui.t("gallery.pages.choices.merge.commit.description") },
				{ value = "squash", label = ui.t("gallery.pages.choices.merge.squash.label"), description = ui.t("gallery.pages.choices.merge.squash.description") },
				{ value = "rebase", label = ui.t("gallery.pages.choices.merge.rebase.label"), description = ui.t("gallery.pages.choices.merge.rebase.description") },
			},
		},
	},
	kit.row(
		Select {
			value = zone,
			name = ui.t("gallery.pages.choices.zone.name"),
			w = 200,
			options = {
				{ value = "hon", label = ui.t("gallery.pages.choices.zone.hon") }, { value = "anc", label = ui.t("gallery.pages.choices.zone.anc") },
				{ value = "van", label = ui.t("gallery.pages.choices.zone.van") }, { value = "den", label = ui.t("gallery.pages.choices.zone.den") },
				{ value = "chi", label = ui.t("gallery.pages.choices.zone.chi") }, { value = "nyc", label = ui.t("gallery.pages.choices.zone.nyc") },
				{ value = "sao", label = ui.t("gallery.pages.choices.zone.sao") }, { value = "lon", label = ui.t("gallery.pages.choices.zone.lon") },
				{ value = "par", label = ui.t("gallery.pages.choices.zone.par") }, { value = "cai", label = ui.t("gallery.pages.choices.zone.cai") },
				{ value = "dub", label = ui.t("gallery.pages.choices.zone.dub") }, { value = "del", label = ui.t("gallery.pages.choices.zone.del") },
				{ value = "sgp", label = ui.t("gallery.pages.choices.zone.sgp") }, { value = "tok", label = ui.t("gallery.pages.choices.zone.tok") },
				{ value = "syd", label = ui.t("gallery.pages.choices.zone.syd") }, { value = "akl", label = ui.t("gallery.pages.choices.zone.akl") },
			},
		},
		Select {
			value = long_one,
			name = ui.t("gallery.pages.choices.long.name"),
			w = 160,
			options = {
				{ value = "long", label = ui.t("gallery.pages.choices.long.long") },
				{ value = "short", label = ui.t("gallery.pages.choices.long.short") },
			},
		},
		Select { value = appearance, size = "lg", w = 200, name = ui.t("gallery.pages.choices.large"), options = { { value = "system", label = ui.t("gallery.pages.choices.appearance.system"), icon = "monitor" }, { value = "light", label = ui.t("gallery.pages.choices.appearance.light"), icon = "global" }, { value = "dark", label = ui.t("gallery.pages.choices.appearance.dark"), icon = "moon" } } }
	),
	kit.row(
		Select { value = appearance, size = "sm", w = 160, name = ui.t("gallery.pages.choices.small"), options = { { value = "system", label = ui.t("gallery.pages.choices.appearance.system") }, { value = "light", label = ui.t("gallery.pages.choices.appearance.light") }, { value = "dark", label = ui.t("gallery.pages.choices.appearance.dark") } } },
		Select { value = appearance, disabled = true, w = 180, name = ui.t("gallery.pages.choices.disabled"), options = { { value = "system", label = ui.t("gallery.pages.choices.appearance.system") } } },
		Select {
			value = editor,
			w = 200,
			name = ui.t("gallery.pages.choices.error.name"),
			placeholder = ui.t("gallery.pages.choices.error.placeholder"),
			options = { { value = "zed", label = "Zed" } },
			error = function()
				return if editor:get() == nil then ui.t("gallery.pages.choices.error.message"):get() else nil
			end,
		}
	)
),
```
