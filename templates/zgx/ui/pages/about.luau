-- About: what the app is made of, and where its parts come from. Keep the
-- credits when you make the template your own: the licences ask for them
-- (see THIRD_PARTY_NOTICES.md).

local ds = require("@ds")

local VERSION = "0.1.0"

-- A source's line: its name leading to its page, and its licence.
local function source(name: string, href: string, licence: Message): Node
	return ui.row {
		gap = "$space.2",
		items = "center",
		flex_wrap = true,
		ds.Link { name, href = href, external = true },
		ds.Text { licence, tone = "secondary" },
	}
end

return {
	id = "about",
	title = ui.t("app.pages.about"),
	demo = function()
		return ui.column {
			w_full = true,
			max_w = 620,
			gap = "$space.6",
			ui.column {
				gap = "$space.2",
				ds.Text { "Bodyshell", style = "title" },
				ds.Text { ui.t("app.about.lead"), tone = "secondary", wrap = true },
			},
			ui.column {
				gap = "$space.3",
				ds.SectionTitle { ui.t("app.about.details") },
				ds.KeyValue {
					key_width = 140,
					items = {
						{ key = ui.t("app.about.version"), value = VERSION, mono = true },
						{ key = ui.t("app.about.interface"), value = "zgx + Luau" },
						{ key = ui.t("app.about.host"), value = "Rust 2024" },
						{ key = ui.t("app.about.platform"), value = ui.shared("platform", ""):peek() },
					},
				},
			},
			ui.column {
				gap = "$space.3",
				ds.SectionTitle { ui.t("app.about.credits") },
				source("Zeron", "https://github.com/zeronsh/zeron", ui.t("app.about.zeron")),
				source("zgx", "https://github.com/zeronsh/zgx", ui.t("app.about.zgx")),
				source("Geist", "https://github.com/vercel/geist-font", ui.t("app.about.geist")),
				source("Solar Icons", "https://github.com/480-Design/Solar-Icon-Set", ui.t("app.about.solar")),
			},
		}
	end,
}
