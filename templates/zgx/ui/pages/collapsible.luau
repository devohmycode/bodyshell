-- The collapsible (ds/collapsible): headers that show or hide what is under
-- them, with a click, Enter or Space.

local ds = require("@ds")
local Collapsible = require("@ds/collapsible")
local kit = require("@pages/kit")

local advanced = ui.state("cl_advanced", false)
local details = ui.state("cl_details", true)
local proxy = ui.state("cl_proxy", false)
local logs = ui.state("cl_logs", true)

return {
	id = "collapsible",
	title = ui.t("gallery.pages.collapsible.title"),
	about = ui.t("gallery.pages.collapsible.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example collapsible
			kit.block(
				ui.t("gallery.pages.collapsible.closed"),
				Collapsible {
					open = advanced,
					title = ui.t("gallery.pages.collapsible.advanced"),
					description = ui.t("gallery.pages.collapsible.advanced_line"),
					w = 360,
					ds.Switch { value = proxy, label = ui.t("gallery.pages.collapsible.proxy") },
					ds.Switch { value = logs, label = ui.t("gallery.pages.collapsible.logs") },
				}
			),
			kit.block(
				ui.t("gallery.pages.collapsible.open"),
				Collapsible {
					open = details,
					title = ui.t("gallery.pages.collapsible.details"),
					w = 360,
					ds.Text { ui.t("gallery.pages.collapsible.details_body"), style = "caption", tone = "secondary", wrap = true },
				}
			)
			-- @bodyshell-example-end
		)
	end,
}
