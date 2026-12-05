-- Adapted from Zeron's design system workbench (apps/zgx/ui/gallery.luau, MIT).
-- Surfaces (cards) and their selection.

local ds = require("@ds")
local kit = require("@pages/kit")

local picked = ui.state("sf_picked", 2)

return {
	id = "surfaces",
	title = ui.t("gallery.pages.surfaces.title"),
	about = ui.t("gallery.pages.surfaces.about"),
	demo = function()
		local function sample(kind: ds.SurfaceKind, label: Message): Node
			return ds.Surface {
				kind = kind,
				w = 140,
				h = 88,
				p = "$space.3",
				ds.Text { label, style = "caption" },
			}
		end
		local cards: { Node } = {}
		for i = 1, 3 do
			table.insert(
				cards,
				ds.Surface {
					selected = function()
						return picked:get() == i
					end,
					on_click = function()
						picked:set(i)
					end,
					w = 140,
					p = "$space.3",
					gap = "$space.1",
					ds.Text { ui.t("gallery.pages.surfaces.selection.option", { n = i }), style = "heading" },
					ds.Text {
						function()
							return if picked:get() == i
								then ui.t("gallery.pages.surfaces.selection.selected"):get()
								else ui.t("gallery.pages.surfaces.selection.hover"):get()
						end,
						style = "caption",
						tone = "secondary",
					},
				}
			)
		end
		return kit.page(
			kit.block(
				ui.t("gallery.pages.surfaces.types.block"),
				kit.row(
					sample("raised", ui.t("gallery.pages.surfaces.types.raised")),
					sample("sunken", ui.t("gallery.pages.surfaces.types.sunken")),
					sample("overlay", ui.t("gallery.pages.surfaces.types.overlay"))
				)
			),
			kit.block(ui.t("gallery.pages.surfaces.selection.block"), kit.row(table.unpack(cards))),
			-- @bodyshell-example card
			kit.block(
				ui.t("gallery.pages.surfaces.card.block"),
				ds.Surface {
					kind = "raised",
					w = 320,
					p = "$space.4",
					gap = "$space.3",
					ds.Text { ui.t("gallery.pages.surfaces.card.title"), style = "heading" },
					ds.Text { ui.t("gallery.pages.surfaces.card.body"), style = "caption", tone = "secondary", wrap = true },
					ui.row {
						gap = "$space.2",
						justify = "end",
						ds.Button { ui.t("gallery.pages.surfaces.card.later"), tone = "ghost", size = "sm" },
						ds.Button { ui.t("gallery.pages.surfaces.card.open"), size = "sm" },
					},
				}
			)
			-- @bodyshell-example-end
		)
	end,
}
