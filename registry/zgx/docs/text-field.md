# Text field

One line of text under its label, with a placeholder, a hint and an error message under it, sizes and a disabled state.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/text-field.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/context_menu.luau`
- `ui/ds/editor_menu.luau`
- `ui/ds/field.luau`
- `ui/ds/menu_at.luau`
- `ui/ds/selection_menu.luau`
- `ui/ds/text_field.luau`
- the components it uses: [dropdown-menu](dropdown-menu.md)
- 7 texts in `ui/locales/en.json`
- 7 texts in `ui/locales/fr.json`
- `TextField = require("@self/text_field"),` in `ui/ds/components.luau`

## Example

From `ui/pages/text_field.luau`, line 27:

```lua
kit.block(
	ui.t("gallery.pages.text_field.labelled.block"),
	ui.row {
		gap = "$space.6",
		items = "start",
		flex_wrap = true,
		kit.form(
			ds.TextField {
				value = name,
				label = ui.t("gallery.pages.text_field.labelled.name"),
				placeholder = "Ada Lovelace",
				hint = ui.t("gallery.pages.text_field.labelled.name_hint"),
			},
			ds.TextField {
				value = email,
				label = ui.t("gallery.pages.text_field.labelled.email"),
				placeholder = "you@example.com",
				icon = "global",
				inputmode = "email",
				error = function()
					local v = email:get()
					return if v ~= "" and not string.find(v, "@.+%.") then ui.t("gallery.pages.text_field.labelled.email_error"):get() else nil
				end,
			}
		),
		kit.form(
			ds.TextField {
				value = password,
				label = ui.t("gallery.pages.text_field.labelled.password"),
				password = true,
				hint = ui.t("gallery.pages.text_field.labelled.password_hint"),
			},
			ds.TextField {
				value = branch,
				label = ui.t("gallery.pages.text_field.labelled.branch"),
				icon = "git-branch",
				clearable = true,
				count = {
					of = function()
						return #branch:get()
					end,
					soft = 40,
					max = 60,
				},
			}
		),
	}
),
```
