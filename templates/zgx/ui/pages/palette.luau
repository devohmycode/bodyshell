-- Adapted from Zeron's design system workbench (apps/zgx/ui/gallery.luau, MIT).
-- The palette (ds/palette.luau): every hue by step, the same in both themes.

local ds = require("@ds")

return {
	id = "palette",
	title = ui.t("gallery.pages.palette.title"),
	about = ui.t("gallery.pages.palette.about"),
	demo = function()
		-- Hues and steps are the palette's token names, the same in every language.
		local STEPS = { "50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950" }
		local HUES = {
			"gray", "red", "orange", "amber", "yellow", "lime", "green", "emerald", "teal",
			"cyan", "sky", "blue", "indigo", "violet", "purple", "fuchsia", "pink", "rose",
		}
		local SWATCH, NAME = 44, 64
		local head: { Node } = { ui.div { w = NAME, shrink = 0 } }
		for _, step in STEPS do
			table.insert(head, ui.text { step, w = SWATCH, shrink = 0, font = "$font.mono", text_size = "$font.size.xs", color = "$text.tertiary", align = "center" })
		end
		local rows: { Node } = { ui.row { gap = "$zeron.space.hair", table.unpack(head) } }
		for _, hue in HUES do
			local cells: { Node } = { ds.Text { hue, style = "caption", tone = "secondary", w = NAME, shrink = 0 } }
			for _, step in STEPS do
				table.insert(cells, ui.div {
					w = SWATCH,
					h = 28,
					shrink = 0,
					rounded = "$radius.sm",
					bg = `$palette.{hue}.{step}`,
					tooltip = `palette.{hue}.{step}`,
				})
			end
			table.insert(rows, ui.row { gap = "$zeron.space.hair", items = "center", table.unpack(cells) })
		end
		return ui.column { gap = "$zeron.space.hair", table.unpack(rows) }
	end,
}
