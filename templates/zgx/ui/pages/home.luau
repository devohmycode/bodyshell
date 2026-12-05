-- The window's first page: what the template is, and where to go from it.
-- Replace it with your app's own first screen.

local ds = require("@ds")
local nav = require("@shell/nav")

-- A card that leads to a page.
local function card(icon: any, title: Message, body: Message, to: string): Node
	return ds.Surface {
		kind = "raised",
		on_click = function()
			nav.go(to)
		end,
		w = 232,
		p = "$space.4",
		gap = "$space.2",
		ds.Icon { name = icon, size = 20, color = "$accent" },
		ds.Text { title, style = "heading" },
		ds.Text { body, style = "caption", tone = "secondary", wrap = true },
	}
end

-- A step of the way in: its number, what to do.
local function step(n: number, text: Message): Node
	return ui.row {
		gap = "$space.3",
		items = "start",
		ds.Count { n = n },
		ds.Text { text, tone = "secondary", wrap = true, grow = 1, min_w = 0 },
	}
end

return {
	id = "home",
	title = ui.t("app.pages.home"),
	demo = function()
		return ui.column {
			w_full = true,
			gap = "$space.6",
			ui.column {
				gap = "$space.2",
				ds.Text { ui.t("app.home.title"), style = "title" },
				ds.Text { ui.t("app.home.lead"), tone = "secondary", wrap = true, max_w = 620 },
			},
			ui.row {
				gap = "$space.3",
				flex_wrap = true,
				items = "stretch",
				card("palette", ui.t("app.home.cards.appearance.title"), ui.t("app.home.cards.appearance.body"), "appearance"),
				-- @bodyshell:if gallery
				card("widget", ui.t("gallery.home.components.title"), ui.t("gallery.home.components.body"), "buttons"),
				card("pen", ui.t("gallery.home.type.title"), ui.t("gallery.home.type.body"), "type"),
				-- @bodyshell:end
			},
			ui.column {
				gap = "$space.3",
				max_w = 620,
				ds.SectionTitle { ui.t("app.home.steps.title") },
				step(1, ui.t("app.home.steps.page")),
				step(2, ui.t("app.home.steps.theme")),
				step(3, ui.t("app.home.steps.rename")),
			},
			ui.column {
				w_full = true,
				max_w = 620,
				ds.Callout {
					tone = "info",
					title = ui.t("app.home.reload.title"),
					body = ui.t("app.home.reload.body"),
				},
			},
		}
	end,
}
