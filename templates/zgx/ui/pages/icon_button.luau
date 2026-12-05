-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/icon_button.luau, MIT).
-- The gallery's Icon button page: every size and tone, lit, disabled, a
-- tooltip moved below, and a bar of them as the find bar has.

local ds = require("@ds")

local function block(title: string | Message, ...: Child): Node
	return ui.column { gap = "$space.3", ds.SectionTitle { title }, ... }
end
local function row(...: Child): Node
	return ui.row { gap = "$space.3", items = "center", flex_wrap = true, ... }
end

return {
	id = "icon-button",
	title = ui.t("gallery.pages.icon_button.title"),
	about = ui.t("gallery.pages.icon_button.about"),
	demo = function(): Node
		local open = ui.state("icon_button_open", false)
		return ui.column {
			gap = "$space.6",
			block(
				ui.t("gallery.pages.icon_button.sizes.block"),
				row(
					ds.IconButton { icon = "more-horizontal", label = ui.t("gallery.pages.icon_button.sizes.small", { size = 22 }), size = "sm" },
					ds.IconButton { icon = "more-horizontal", label = ui.t("gallery.pages.icon_button.sizes.medium", { size = 24 }), size = "md" },
					ds.IconButton { icon = "more-horizontal", label = ui.t("gallery.pages.icon_button.sizes.large", { size = 28 }), size = "lg" }
				)
			),
			block(
				ui.t("gallery.pages.icon_button.tones.block"),
				row(
					ds.IconButton { icon = "pen", label = ui.t("gallery.pages.icon_button.tones.normal") },
					ds.IconButton { icon = "pen", label = ui.t("gallery.pages.icon_button.tones.quiet"), tone = "quiet" },
					ds.IconButton { icon = "pen", label = ui.t("gallery.pages.icon_button.tones.quiet_small"), tone = "quiet", size = "sm" }
				)
			),
			block(
				ui.t("gallery.pages.icon_button.states.block"),
				row(
					ds.IconButton {
						icon = "more-horizontal",
						label = ui.t("gallery.pages.icon_button.states.lit"),
						lit = open,
						on_click = function()
							open:set(not open:peek())
						end,
					},
					ds.IconButton { icon = "arrow-left", label = ui.t("gallery.pages.icon_button.states.disabled"), disabled = true },
					ds.IconButton { icon = "arrow-down", label = ui.t("gallery.pages.icon_button.states.tooltip_below"), tooltip_side = "bottom" }
				)
			),
			block(
				ui.t("gallery.pages.icon_button.bar.block"),
				ds.Glass {
					kind = "island",
					p = "$space.1",
					w = 220,
					ui.row {
						gap = "$zeron.space.hair",
						items = "center",
						ui.text {
							ui.t("gallery.pages.icon_button.bar.position", { current = 3, total = 12 }),
							grow = 1,
							px = "$space.2",
							text_size = "$font.size.xs",
							color = "$text.tertiary",
						},
						ds.IconButton { icon = "arrow-up", label = ui.t("gallery.pages.icon_button.bar.previous"), size = "sm", tooltip_side = "bottom" },
						ds.IconButton { icon = "arrow-down", label = ui.t("gallery.pages.icon_button.bar.next"), size = "sm", tooltip_side = "bottom" },
						ds.IconButton { icon = "close", label = ui.t("gallery.pages.icon_button.bar.close"), size = "sm", tooltip_side = "bottom" },
					},
				}
			),
		}
	end,
}
