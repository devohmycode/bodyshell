# List

A list box of items, one chosen or several, the choice in the theme's accent: arrows, Home, End and first letters move, Enter or a double click opens an item.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/list.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/list.luau`
- `List = require("@self/list"),` in `ui/ds/components.luau`

## Example

From `ui/pages/list.luau`, line 72:

```lua
kit.block(
	ui.t("gallery.pages.list.one"),
	List {
		value = mailbox,
		items = boxes,
		label = ui.t("gallery.pages.list.mailboxes"),
		w = 280,
		on_open = function(v: any)
			opened:set(v)
		end,
	},
	ds.Text { opened_line, style = "caption", tone = "tertiary" }
),
kit.block(
	ui.t("gallery.pages.list.several"),
	List { value = languages, items = langs, multiple = true, label = ui.t("gallery.pages.list.languages"), w = 280 },
	ds.Text {
		function()
			return ui.t("gallery.pages.list.chosen", { n = #(languages:get() :: { any }) }):get()
		end,
		style = "caption",
		tone = "tertiary",
	}
),
```
