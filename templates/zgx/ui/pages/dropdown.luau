-- Adapted from Zeron's design system workbench (apps/zgx/ui/gallery.luau, MIT).
-- The dropdown: a trigger, a searched list, actions below.

local ds = require("@ds")
local Dropdown = require("@ds/dropdown")
local kit = require("@pages/kit")

local project = ui.state("dd_project", "comet" :: string?)

-- Project names are data, the same in every language.
local PROJECTS: { Dropdown.Item } = {
	{ value = "aurora", label = "aurora" },
	{ value = "comet", label = "comet" },
	{ value = "zgx", label = "zgx" },
	{ value = "showcase", label = "showcase" },
	{ value = "atlas", label = "atlas" },
	{ value = "beacon", label = "beacon" },
	{ value = "cinder", label = "cinder" },
	{ value = "delta", label = "delta" },
	{ value = "foam", label = "foam" },
	{ value = "fjord", label = "fjord" },
	{ value = "glacier", label = "glacier" },
	{ value = "harbor", label = "harbor" },
	{ value = "indigo", label = "indigo" },
	{ value = "jonquil", label = "jonquil" },
	{ value = "lumen", label = "lumen" },
	{ value = "meridian", label = "meridian" },
	{ value = "nimbus", label = "nimbus" },
	{ value = "orbit", label = "orbit" },
}

return {
	id = "dropdown",
	title = ui.t("gallery.pages.dropdown.title"),
	about = ui.t("gallery.pages.dropdown.about"),
	demo = function()
		return kit.page(
			kit.block(
				ui.t("gallery.pages.dropdown.block"),
				kit.row(
					ds.Dropdown {
						value = project,
						label = ui.t("gallery.pages.dropdown.label"),
						icon = "folder",
						placeholder = ui.t("gallery.pages.dropdown.placeholder"),
						search = ui.t("gallery.pages.dropdown.search"),
						items = PROJECTS,
						actions = {
							{ label = ui.t("gallery.pages.dropdown.new"), icon = "plus" },
							{
								label = ui.t("gallery.pages.dropdown.none"),
								icon = "close",
								on_click = function()
									project:set(nil)
								end,
							},
						},
					}
				)
			)
		)
	end,
}
