-- The separator (ds/separator): a hairline across, a stronger one, one with
-- a word in it; down, between a bar's groups and down a whole row.

local ds = require("@ds")
local Separator = require("@ds/separator")
local kit = require("@pages/kit")

return {
	id = "separator",
	title = ui.t("gallery.pages.separator.title"),
	about = ui.t("gallery.pages.separator.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example separator
			kit.block(
				ui.t("gallery.pages.separator.across"),
				ui.column {
					w = 360,
					gap = "$space.3",
					ds.Text { ui.t("gallery.pages.separator.above"), tone = "secondary" },
					Separator {},
					ds.Text { ui.t("gallery.pages.separator.below"), tone = "secondary" },
					Separator { strong = true },
					ds.Button { ui.t("gallery.pages.separator.sign_in"), tone = "secondary", w_full = true },
					Separator { label = ui.t("gallery.pages.separator.or") },
					ds.Button { ui.t("gallery.pages.separator.new_account"), tone = "ghost", w_full = true },
				}
			),
			kit.block(
				ui.t("gallery.pages.separator.down"),
				ds.Glass {
					kind = "island",
					p = "$space.1",
					ui.row {
						gap = "$space.1",
						items = "center",
						ds.IconButton { icon = "copy", label = ui.t("gallery.pages.separator.copy") },
						ds.IconButton { icon = "scissors", label = ui.t("gallery.pages.separator.cut") },
						Separator { vertical = true },
						ds.IconButton { icon = "trash-bin-minimalistic", label = ui.t("gallery.pages.separator.delete") },
					},
				},
				ui.row {
					gap = "$space.4",
					items = "center",
					ui.column {
						gap = "$space.1",
						ds.Text { ui.t("gallery.pages.separator.left_title"), style = "heading" },
						ds.Text { ui.t("gallery.pages.separator.left_body"), style = "caption", tone = "secondary" },
					},
					Separator { vertical = true, length = "full" },
					ui.column {
						gap = "$space.1",
						ds.Text { ui.t("gallery.pages.separator.right_title"), style = "heading" },
						ds.Text { ui.t("gallery.pages.separator.right_body"), style = "caption", tone = "secondary" },
					},
				}
			)
			-- @bodyshell-example-end
		)
	end,
}
