-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/text_area.luau, MIT).
-- Multi-line text field: auto-grow with a cap, and a commit message's
-- subject count.

local TextArea = require("@ds/text_area")
local kit = require("@pages/kit")

-- (What the fields hold to begin with is read once, in the locale of the
-- moment: from then on it is what the user writes.)
local notes = ui.state("ta_notes", "")
local message = ui.state("ta_message", ui.t("gallery.pages.text_area.commit.sample"):get())
local review = ui.state("ta_review", ui.t("gallery.pages.text_area.review.sample"):get())
local bad = ui.state("ta_bad", "")

return {
	id = "text_area",
	title = ui.t("gallery.pages.text_area.title"),
	about = ui.t("gallery.pages.text_area.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example textarea
			kit.block(
				ui.t("gallery.pages.text_area.grows.block"),
				ui.row {
					gap = "$space.6",
					items = "start",
					flex_wrap = true,
					TextArea {
						value = notes,
						label = ui.t("gallery.pages.text_area.grows.notes"),
						placeholder = ui.t("gallery.pages.text_area.grows.notes_placeholder"),
						hint = ui.t("gallery.pages.text_area.grows.notes_hint"),
						rows = 3,
						max_rows = 8,
					},
					TextArea {
						value = bad,
						label = ui.t("gallery.pages.text_area.grows.description"),
						rows = 2,
						error = function()
							return if bad:get() == "" then ui.t("gallery.pages.text_area.grows.description_error"):get() else nil
						end,
					},
				}
			),
			-- @bodyshell-example-end
			kit.block(
				ui.t("gallery.pages.text_area.commit.block"),
				TextArea {
					value = message,
					label = ui.t("gallery.pages.text_area.commit.label"),
					placeholder = ui.t("gallery.pages.text_area.commit.placeholder"),
					subject = { soft = 50, max = 72 },
					rows = 3,
					max_rows = 10,
					w = 440,
					-- (The platform's own way to write it: ⌘↵ on a Mac, Ctrl+Enter elsewhere.)
					hint = ui.t("gallery.pages.text_area.commit.hint", { keys = ui.shortcut_text("cmd+enter") }),
				}
			),
			kit.block(
				ui.t("gallery.pages.text_area.review.block"),
				TextArea { value = review, size = "sm", rows = 2, max_rows = 6, name = ui.t("gallery.pages.text_area.review.reply"), w = 360 }
			)
		)
	end,
}
