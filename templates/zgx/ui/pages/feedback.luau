-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/feedback.luau, MIT).
-- Empty states and progress.

local EmptyState = require("@ds/empty_state")
local progress = require("@ds/progress")
local Surface = require("@ds/surface")
local Button = require("@ds/button")
local kit = require("@pages/kit")

local amount = ui.state("fb_amount", 0.42)

return {
	id = "feedback",
	title = ui.t("gallery.pages.feedback.title"),
	about = ui.t("gallery.pages.feedback.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example empty-state
			kit.block(
				ui.t("gallery.pages.feedback.empty.block"),
				ui.row {
					gap = "$space.4",
					items = "stretch",
					flex_wrap = true,
					Surface {
						kind = "raised",
						w = 400,
						EmptyState {
							icon = "pull-request",
							title = ui.t("gallery.pages.feedback.empty.prs"),
							body = ui.t("gallery.pages.feedback.empty.prs_body"),
							action = { label = ui.t("gallery.pages.feedback.empty.new_pr"), icon = "plus" },
							secondary = { label = ui.t("gallery.pages.feedback.empty.learn_more") },
						},
					},
					Surface {
						kind = "raised",
						w = 280,
						EmptyState {
							icon = "check-circle",
							size = "sm",
							fill = true,
							title = ui.t("gallery.pages.feedback.empty.clean"),
							body = ui.t("gallery.pages.feedback.empty.clean_body"),
						},
					},
					Surface {
						kind = "raised",
						w = 280,
						EmptyState {
							icon = "search",
							size = "sm",
							fill = true,
							-- (What was searched for is data, a value of the message.)
							title = ui.t("gallery.pages.feedback.empty.no_results", { query = "zgx" }),
							body = ui.t("gallery.pages.feedback.empty.no_results_body"),
							action = { label = ui.t("gallery.pages.feedback.empty.clear_filter") },
						},
					},
				}
			),
			-- @bodyshell-example-end
			-- @bodyshell-example progress-bar
			kit.block(
				ui.t("gallery.pages.feedback.bar.block"),
				ui.column {
					gap = "$space.4",
					w = 360,
					progress.ProgressBar { value = amount, w_full = true, label = ui.t("gallery.pages.feedback.bar.uploading") },
					progress.ProgressBar { value = amount, w_full = true, size = "thin", tone = "success" },
					progress.ProgressBar { w_full = true, label = ui.t("gallery.pages.feedback.bar.indexing") },
					progress.ProgressBar { value = amount, w_full = true, size = "thick", tone = "warning" },
				},
				kit.row(
					Button {
						ui.t("gallery.pages.feedback.bar.less"),
						size = "sm",
						tone = "secondary",
						on_click = function()
							amount:set(math.max(0, amount:peek() - 0.2))
						end,
					},
					Button {
						ui.t("gallery.pages.feedback.bar.more"),
						size = "sm",
						tone = "secondary",
						on_click = function()
							amount:set(math.min(1, amount:peek() + 0.2))
						end,
					}
				)
			),
			-- @bodyshell-example-end
			kit.block(
				ui.t("gallery.pages.feedback.ring.block"),
				kit.row(
					progress.ProgressRing { value = amount },
					progress.ProgressRing { value = amount, size = 24 },
					progress.ProgressRing { value = amount, size = 32, tone = "success" },
					-- @bodyshell-example spinner
					progress.ProgressRing {},
					progress.ProgressRing { size = 24, tone = "neutral" },
					progress.ProgressRing { size = 32 }
					-- @bodyshell-example-end
				)
			)
		)
	end,
}
