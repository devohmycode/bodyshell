-- Adapted from Zeron's design system workbench (apps/zgx/ui/gallery.luau, MIT).
-- Type: the styles and tones of `ds.Text`.

local ds = require("@ds")
local kit = require("@pages/kit")

return {
	id = "type",
	title = ui.t("gallery.pages.type.title"),
	about = ui.t("gallery.pages.type.about"),
	demo = function()
		return kit.page(
			kit.block(
				ui.t("gallery.pages.type.styles.block"),
				ds.Text { ui.t("gallery.pages.type.styles.display"), style = "display" },
				ds.Text { ui.t("gallery.pages.type.styles.title"), style = "title" },
				ds.Text { ui.t("gallery.pages.type.styles.heading"), style = "heading" },
				ds.Text { ui.t("gallery.pages.type.styles.body"), style = "body" },
				ds.Text { ui.t("gallery.pages.type.styles.caption"), style = "caption" },
				ds.Text { ui.t("gallery.pages.type.styles.label"), style = "label" },
				-- (A command is code, the same in every language.)
				ds.Text { "cargo run --release", style = "mono" }
			),
			kit.block(
				ui.t("gallery.pages.type.tones.block"),
				ds.Text { ui.t("gallery.pages.type.tones.primary"), tone = "primary" },
				ds.Text { ui.t("gallery.pages.type.tones.secondary"), tone = "secondary" },
				ds.Text { ui.t("gallery.pages.type.tones.tertiary"), tone = "tertiary" },
				ds.Text { ui.t("gallery.pages.type.tones.accent"), tone = "accent" },
				ds.Text { ui.t("gallery.pages.type.tones.danger"), tone = "danger" }
			)
		)
	end,
}
