-- Adapted from Zeron's design system workbench (apps/zgx/ui/gallery.luau, MIT).
-- The switch and the segmented control.

local ds = require("@ds")
local kit = require("@pages/kit")

local on = ui.state("tg_on", true)
local density = ui.state("tg_density", "regular")

return {
	id = "toggles",
	title = ui.t("gallery.pages.toggles.title"),
	about = ui.t("gallery.pages.toggles.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example switch
			kit.block(
				ui.t("gallery.pages.toggles.blocks.switch"),
				kit.row(
					ds.Switch { value = on, label = ui.t("gallery.pages.toggles.example") },
					ds.Text {
						function()
							return if on:get() then ui.t("gallery.pages.toggles.on"):get() else ui.t("gallery.pages.toggles.off"):get()
						end,
						tone = "secondary",
					}
				)
			),
			-- @bodyshell-example-end
			kit.block(
				ui.t("gallery.pages.toggles.blocks.segments"),
				kit.row(
					ds.Segmented {
						value = density,
						options = {
							{ value = "compact", label = ui.t("gallery.pages.toggles.density.compact") },
							{ value = "regular", label = ui.t("gallery.pages.toggles.density.regular") },
							{ value = "roomy", label = ui.t("gallery.pages.toggles.density.roomy") },
						},
						segment = 80,
					}
				)
			)
		)
	end,
}
