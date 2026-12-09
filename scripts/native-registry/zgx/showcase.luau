-- Every component of zgx's native registry once, as a project that took
-- them one by one has them (require("@ds/components")).
-- scripts/test-native-registry.sh copies this page into each project it
-- tests, beside ui/app.luau, and showcase.test.luau (in ui/tests/) mounts it
-- headless. Its own words are plain: the words tested are the components'
-- (their labels, placeholders and buttons), in English and in French.

local ds = require("@ds/components")
ds.setup()

local language = ui.state("showcase_language", "en")
ui.effect(function()
	ui.locale:set(language:get())
end)

local OPTIONS = { { value = "a", label = "A" }, { value = "b", label = "B" } }
local on = ui.state("showcase_on", true)
local checked = ui.state("showcase_checked", true)
local choice = ui.state("showcase_choice", "a")
local picked = ui.state("showcase_picked", "a")
local level = ui.state("showcase_level", 40)
local tab = ui.state("showcase_tab", "a")
local item = ui.state("showcase_item", "a")
local line = ui.state("showcase_line", "")
local notes = ui.state("showcase_notes", "")
local rows = ui.state("showcase_rows", { { name = "a.luau", size = 2 }, { name = "b.luau", size = 3 } })
local sort = ui.state("showcase_sort", nil :: any)
local selection = ui.state("showcase_selection", {} :: { number })
local expanded = ui.state("showcase_expanded", true)
local asking = ui.state("showcase_dialog", false)
local confirming = ui.state("showcase_confirm", false)

return ui.overlay {
	w_full = true,
	h_full = true,
	ui.scroll {
		w_full = true,
		h_full = true,
		ui.column {
			p = "$space.4",
			gap = "$space.3",
			w = 480,
			ds.Button { "Button" },
			ds.Button {
				"Toast",
				tone = "ghost",
				on_click = function()
					ds.toast.show { title = "Toast", tone = "success" }
				end,
			},
			ds.TextField { value = line, label = "Text field", hint = "Hint" },
			ds.TextArea { value = notes, label = "Text area" },
			ds.Checkbox { value = checked, label = "Checkbox" },
			ds.Switch { value = on, label = "Switch" },
			ds.RadioGroup { value = choice, label = "Radio group", options = OPTIONS },
			ds.Select { value = picked, label = "Select", options = OPTIONS },
			ds.Slider { value = level, min = 0, max = 100, step = 1, label = "Slider", w_full = true },
			ds.Tabs { value = tab, label = "Tabs", options = OPTIONS },
			ds.List { value = item, items = OPTIONS, label = "List", w = 280 },
			ds.Table {
				label = "Table",
				columns = {
					{ id = "name", title = "Name", width = 160, sortable = true },
					{ id = "size", title = "Size", width = 80, align = "end" },
				},
				rows = rows,
				sort = sort,
				selection = selection,
			},
			ds.Menu.Panel {
				w = "$zeron.menu.width",
				ds.Menu.Group { ds.Menu.Row { icon = "pen", label = "Menu row", on_click = function() end } },
			},
			ds.Button { "Tooltip", tone = "secondary", tooltip = ds.Tooltip { "Tip" } },
			ds.IconButton { icon = "settings", label = "Settings" },
			ds.ProgressBar {
				value = function()
					return level:get() / 100
				end,
				w_full = true,
			},
			ds.ProgressBar { w_full = true },
			ds.ProgressRing {},
			ds.ProgressRing {
				value = function()
					return level:get() / 100
				end,
				size = 24,
			},
			ds.Callout { tone = "info", title = "Callout", body = "Body" },
			ds.Banner { tone = "warning", title = "Banner", on_dismiss = function() end },
			ds.Badge { "Badge", tone = "accent" },
			ds.Count { n = 3 },
			ds.EmptyState { icon = "inbox", title = "Empty state", body = "Nothing yet" },
			ds.Surface { kind = "raised", p = "$space.4", ds.Text { "Card" } },
			ds.Separator {},
			ds.Separator { label = "Or" },
			ds.Collapsible { open = expanded, title = "Collapsible", ds.Text { "Inside" } },
		},
	},
	ds.Dialog {
		open = asking,
		title = "Dialog",
		confirm = { label = "OK" },
		ds.TextField { value = line, name = "Name", w_full = true },
	},
	ds.ConfirmDialog {
		open = confirming,
		title = "Confirm dialog",
		body = "Body",
		tone = "danger",
		confirm_text = "word",
		confirm = { label = "Delete" },
	},
	ds.toast.Host {},
}
