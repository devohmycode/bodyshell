-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/search_field.luau, MIT).
-- Search field.

local SearchField = require("@ds/search_field")
local kit = require("@pages/kit")

local query = ui.state("sf_query", "")
local branches = ui.state("sf_branches", "feature/")
local pill = ui.state("sf_pill", "")
local small = ui.state("sf_small", "")

-- Branch names are data, the same in every language.
local BRANCHES = { "main", "feature/components", "feature/editor", "feature/pages", "release/0.3" }

return {
	id = "search_field",
	title = ui.t("gallery.pages.search_field.title"),
	about = ui.t("gallery.pages.search_field.about"),
	demo = function()
		return kit.page(
			kit.block(
				ui.t("gallery.pages.search_field.empty"),
				SearchField { value = query, placeholder = ui.t("gallery.pages.search_field.search_settings"), shortcut = "cmd+f", w = 280 }
			),
			kit.block(
				ui.t("gallery.pages.search_field.filter"),
				SearchField {
					value = branches,
					placeholder = ui.t("gallery.pages.search_field.filter_branches"),
					w = 280,
					results = function()
						local q = string.lower(branches:get())
						local n = 0
						for _, b in BRANCHES do
							if string.find(b, q, 1, true) then
								n += 1
							end
						end
						return n
					end,
				}
			),
			kit.block(
				ui.t("gallery.pages.search_field.shapes"),
				kit.row(
					SearchField { value = small, size = "sm", placeholder = ui.t("gallery.pages.search_field.search_files"), w = 200 },
					SearchField { value = pill, shape = "pill", placeholder = ui.t("gallery.pages.search_field.search_pull_requests"), w = 260 }
				)
			)
		)
	end,
}
