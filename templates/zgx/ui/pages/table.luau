-- The table (ds/table, on zgx's data grid): the design system's files under
-- a header that stays in sight as they scroll. A header's click sorts by its
-- column; a click or the arrows select a row, Shift and ⌘ (Ctrl) more;
-- Enter or a double click opens one.

local ds = require("@ds")
local Table = require("@ds/table")
local kit = require("@pages/kit")

-- File names and sizes are data; their kind is a word of the locale's.
local function kind(name: string): string
	if string.find(name, "%.luau$") then
		return "script"
	elseif string.find(name, "%.json$") then
		return "data"
	elseif string.find(name, "%.ttf$") then
		return "font"
	end
	return "document"
end
local files: { any } = {}
for i, name in {
	"app.luau",
	"badge.luau",
	"banner.luau",
	"button.luau",
	"checkbox.luau",
	"collapsible.luau",
	"control.luau",
	"dialog.luau",
	"dropdown.luau",
	"empty_state.luau",
	"Geist.ttf",
	"GeistMono.ttf",
	"icon.luau",
	"list.luau",
	"menu.luau",
	"progress.luau",
	"radio.luau",
	"README.md",
	"select.luau",
	"separator.luau",
	"slider.luau",
	"switch.luau",
	"table.luau",
	"tabs.luau",
	"text_area.luau",
	"text_field.luau",
	"toast.luau",
	"tokens.luau",
	"tooltip.luau",
	"zeron-dark.json",
	"zeron-light.json",
} do
	table.insert(files, { name = name, kind = kind(name), size = (i * 37) % 61 + 2 })
end

local rows = ui.state("tbl_rows", files)
local sort = ui.state("tbl_sort", nil :: GridSort?)
local selection = ui.state("tbl_selection", {} :: { number })
local opened = ui.state("tbl_opened", "")

return {
	id = "table",
	title = ui.t("gallery.pages.table.title"),
	about = ui.t("gallery.pages.table.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example table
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
			-- @bodyshell-example-end
		)
	end,
}
