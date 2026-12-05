-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/badges.luau,
-- MIT), without the git pages' badges.
-- Badges, tags, pills, counts, dots, people and time.

local badge = require("@ds/badge")
local people = require("@ds/people")
local kit = require("@pages/kit")

local filters = ui.state("bd_filters", { true, false, false })

local TEAM: { people.Who } = {
	{ id = "ada", name = "Ada Lovelace" },
	{ id = "grace", name = "Grace Hopper" },
	{ id = "alan", name = "Alan Turing" },
	{ id = "katherine", name = "Katherine Johnson" },
	{ id = "edsger", name = "Edsger Dijkstra" },
	{ id = "barbara", name = "Barbara Liskov" },
}

-- Each tone, by its name as shown.
local TONES = {
	{ tone = "neutral", label = ui.t("gallery.pages.badges.tones.neutral") },
	{ tone = "accent", label = ui.t("gallery.pages.badges.tones.accent") },
	{ tone = "info", label = ui.t("gallery.pages.badges.tones.info") },
	{ tone = "success", label = ui.t("gallery.pages.badges.tones.success") },
	{ tone = "warning", label = ui.t("gallery.pages.badges.tones.warning") },
	{ tone = "danger", label = ui.t("gallery.pages.badges.tones.danger") },
}

return {
	id = "badges",
	title = ui.t("gallery.pages.badges.title"),
	about = ui.t("gallery.pages.badges.about"),
	demo = function()
		local tones = {}
		for _, t in TONES do
			table.insert(tones, badge.Badge { t.label, tone = t.tone :: any })
		end
		local tones_md = {}
		for _, t in TONES do
			table.insert(tones_md, badge.Badge { t.label, tone = t.tone :: any, size = "md", dot = true })
		end
		local filter_tags = {}
		for i, name in {
			ui.t("gallery.pages.badges.tags.mine"),
			ui.t("gallery.pages.badges.tags.to_review"),
			ui.t("gallery.pages.badges.tags.in_conflict"),
		} do
			table.insert(filter_tags, badge.Tag {
				-- (A tag's text is typed a string; a message reads as one there.)
				name :: any,
				selected = function()
					return filters:get()[i]
				end,
				on_click = function()
					filters:set_key(i, not filters:peek()[i])
				end,
			})
		end
		local now = os.time()
		return kit.page(
			-- @bodyshell-example badge
			kit.block(ui.t("gallery.pages.badges.tones.block"), kit.row(table.unpack(tones)), kit.row(table.unpack(tones_md))),
			kit.block(
				ui.t("gallery.pages.badges.looks.block"),
				kit.row(
					badge.Badge { ui.t("gallery.pages.badges.looks.soft"), tone = "accent", size = "md" },
					badge.Badge { ui.t("gallery.pages.badges.looks.solid"), tone = "accent", size = "md", look = "solid" },
					badge.Badge { ui.t("gallery.pages.badges.looks.outline"), tone = "accent", size = "md", look = "outline" },
					badge.Badge { ui.t("gallery.pages.badges.looks.pill"), tone = "success", size = "md", shape = "pill" },
					badge.Badge { ui.t("gallery.pages.badges.looks.new"), tone = "danger", look = "solid", shape = "pill" },
					badge.Badge { "v0.1.0", mono = true },
					badge.Badge { icon = "star-bold", tone = "warning", label = ui.t("gallery.pages.badges.looks.favourite") }
				)
			),
			-- @bodyshell-example-end
			kit.block(
				ui.t("gallery.pages.badges.counts.block"),
				kit.row(
					badge.Count { n = 3 },
					badge.Count { n = 12, tone = "accent" },
					badge.Count { n = 4, tone = "danger", solid = true },
					badge.Count { n = 240, solid = true, tone = "accent" },
					-- (A dot's label is typed a string; a message names it as well.)
					badge.Dot { tone = "success", label = ui.t("gallery.pages.badges.counts.online") :: any },
					badge.Dot { tone = "warning", pulse = true, label = ui.t("gallery.pages.badges.counts.running") :: any },
					badge.Dot { tone = "danger", label = ui.t("gallery.pages.badges.counts.failed") :: any },
					badge.Dot { color = "$text.tertiary", label = ui.t("gallery.pages.badges.counts.offline") :: any }
				)
			),
			kit.block(
				ui.t("gallery.pages.badges.tags.block"),
				-- A repository's label names and a branch's are data, the same
				-- in every language.
				kit.row(
					badge.Tag { "interface", hue = "violet", on_remove = function() end },
					badge.Tag { "design-system", hue = "emerald", on_remove = function() end },
					badge.Tag { "bug", hue = "red" },
					badge.Tag { "feature/components", icon = "git-branch" },
					badge.Tag { "small", size = "sm", on_remove = function() end }
				),
				kit.row(table.unpack(filter_tags))
			),
			kit.block(
				ui.t("gallery.pages.badges.people.block"),
				kit.row(
					people.AvatarStack { people = TEAM, max = 3 },
					people.AvatarStack { people = { TEAM[1], TEAM[2] }, size = 24 },
					people.AvatarStack { people = TEAM, size = 16, max = 4 },
					-- (A detail that's a message: the text Person would make of a string.)
					people.Person {
						id = "ada",
						name = "Ada Lovelace",
						detail = ui.text { ui.t("gallery.pages.badges.people.author"), text_size = "$font.size.sm", color = "$text.tertiary", shrink = 0 },
					},
					people.Timestamp { at = now - 20 },
					people.Timestamp { at = now - 60 * 7 },
					people.Timestamp { at = now - 3600 * 5 },
					people.Timestamp { at = now - 86400 * 9 },
					people.Timestamp { at = now - 3600 * 5, compact = true }
				)
			)
		)
	end,
}
