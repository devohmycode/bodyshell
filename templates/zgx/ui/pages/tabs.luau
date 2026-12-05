-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/tabs.luau, MIT).
-- Tabs, underline and pill.

local Tabs = require("@ds/tabs")
local kit = require("@pages/kit")

local section = ui.state("tb_section", "conversation")
local view = ui.state("tb_view", "open")
local settings = ui.state("tb_settings", "general")
local small = ui.state("tb_small", "unified")

return {
	id = "tabs",
	title = ui.t("gallery.pages.tabs.title"),
	about = ui.t("gallery.pages.tabs.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example tabs
			kit.block(
				ui.t("gallery.pages.tabs.sections.block"),
				ui.column {
					w = 560,
					Tabs {
						value = section,
						label = ui.t("gallery.pages.tabs.sections.label"),
						options = {
							{ value = "conversation", label = ui.t("gallery.pages.tabs.sections.conversation"), icon = "chat-round-line", count = 8 },
							{ value = "commits", label = ui.t("gallery.pages.tabs.sections.commits"), icon = "git-branch", count = 3 },
							{ value = "checks", label = ui.t("gallery.pages.tabs.sections.checks"), icon = "checklist", count = 12 },
							{ value = "files", label = ui.t("gallery.pages.tabs.sections.files"), icon = "document", count = 21 },
						},
					},
				}
			),
			kit.block(
				ui.t("gallery.pages.tabs.plain.block"),
				ui.column {
					w = 420,
					Tabs {
						value = settings,
						options = {
							{ value = "general", label = ui.t("gallery.pages.tabs.plain.general") },
							{ value = "agents", label = ui.t("gallery.pages.tabs.plain.agents") },
							-- (Git is a name, the same in every language.)
							{ value = "git", label = "Git" },
							{ value = "beta", label = ui.t("gallery.pages.tabs.plain.beta"), disabled = true },
						},
					},
				}
			),
			kit.block(
				ui.t("gallery.pages.tabs.pill.block"),
				Tabs {
					value = view,
					look = "pill",
					label = ui.t("gallery.pages.tabs.pill.label"),
					options = {
						{ value = "open", label = ui.t("gallery.pages.tabs.pill.open"), count = 14 },
						{ value = "review", label = ui.t("gallery.pages.tabs.pill.review"), count = 3 },
						{ value = "mine", label = ui.t("gallery.pages.tabs.pill.mine") },
						{ value = "closed", label = ui.t("gallery.pages.tabs.pill.closed") },
					},
				},
				Tabs {
					value = small,
					look = "pill",
					size = "sm",
					options = {
						{ value = "unified", label = ui.t("gallery.pages.tabs.pill.unified") },
						{ value = "split", label = ui.t("gallery.pages.tabs.pill.split") },
					},
				}
			)
			-- @bodyshell-example-end
		)
	end,
}
