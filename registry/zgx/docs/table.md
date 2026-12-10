# Table

Records in rows under a header that stays in sight as they scroll, on zgx's data grid: a header sorts its column, the mouse and the arrows select rows.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/table.json   # in any zgx 0.1.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/ds/table.luau`
- `Table = require("@self/table"),` in `ui/ds/components.luau`

## Example

From `ui/pages/table.luau`, line 70:

```lua
kit.block(
	ui.t("gallery.pages.table.files"),
	Table {
		label = ui.t("gallery.pages.table.label"),
		columns = {
			{ id = "name", title = ui.t("gallery.pages.table.name"), width = 220, sortable = true },
			{ id = "kind", title = ui.t("gallery.pages.table.kind"), width = 140, sortable = true },
			{ id = "size", title = ui.t("gallery.pages.table.size"), width = 100, sortable = true, align = "end" },
		},
		rows = rows,
		sort = sort,
		selection = selection,
		cell = function(value: any, column: string): string
			if column == "kind" then
				return ui.t("gallery.pages.table.kinds." .. value):get()
			elseif column == "size" then
				return ui.t("gallery.pages.table.kb", { n = value }):get()
			end
			return tostring(value)
		end,
		on_activate = function(row: number)
			opened:set(rows:peek()[row].name)
		end,
		w = 480,
		h = 280,
	},
	ds.Text {
		function()
			local n = #selection:get()
			local name = opened:get()
			local picked = ui.t("gallery.pages.table.selected", { n = n }):get()
			if name == "" then
				return picked
			end
			return picked .. " · " .. ui.t("gallery.pages.table.opened", { name = name }):get()
		end,
		style = "caption",
		tone = "tertiary",
	}
)
```
