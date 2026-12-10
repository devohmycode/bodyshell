-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/overlays.luau, MIT).
-- Dialogs, sheets and tooltips.

local dialog = require("@ds/dialog")
local ConfirmDialog = require("@ds/confirm_dialog")
local Button = require("@ds/button")
local IconButton = require("@ds/icon_button").IconButton
local Tooltip = require("@ds/tooltip")
local TextField = require("@ds/text_field")
local TextArea = require("@ds/text_area")
local Select = require("@ds/select")
local Checkbox = require("@ds/checkbox")
local kit = require("@pages/kit")

local ask = ui.state("ov_ask", false)
local discard = ui.state("ov_discard", false)
local delete = ui.state("ov_delete", false)
local sheet = ui.state("ov_sheet", false)
local bottom = ui.state("ov_bottom", false)
local name = ui.state("ov_name", "")
-- (Its text the user edits, read once in the locale's words.)
local title = ui.state("ov_title", ui.t("gallery.pages.overlays.components"):get())
local body = ui.state("ov_body", "")
local base = ui.state("ov_base", "main")
local draft = ui.state("ov_draft", false)

return {
	id = "overlays",
	title = ui.t("gallery.pages.overlays.title"),
	about = ui.t("gallery.pages.overlays.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example dialog
			kit.block(
				ui.t("gallery.pages.overlays.dialogs"),
				kit.row(
					Button { ui.t("gallery.pages.overlays.rename.action"), tone = "secondary", on_click = ui.set(ask, true) },
					-- @bodyshell-example confirm-dialog
					Button { ui.t("gallery.pages.overlays.discard.button"), tone = "secondary", on_click = ui.set(discard, true) },
					Button { ui.t("gallery.pages.overlays.delete.action"), tone = "danger", on_click = ui.set(delete, true) }
					-- @bodyshell-example-end
				)
			),
			-- @bodyshell-example-end
			kit.block(
				ui.t("gallery.pages.overlays.sheets"),
				kit.row(
					Button { ui.t("gallery.pages.overlays.pull_request.title"), tone = "secondary", on_click = ui.set(sheet, true) },
					Button { ui.t("gallery.pages.overlays.bottom.button"), tone = "ghost", on_click = ui.set(bottom, true) }
				)
			),
			-- @bodyshell-example tooltip
			kit.block(
				ui.t("gallery.pages.overlays.tooltips.block"),
				kit.row(
					Button { ui.t("gallery.pages.overlays.tooltips.button"), tone = "secondary", tooltip = Tooltip { ui.t("gallery.pages.overlays.tooltips.tip") } },
					IconButton { icon = "settings", label = ui.t("gallery.pages.overlays.tooltips.icon") }
				)
			),
			-- @bodyshell-example-end
			-- @bodyshell-example dialog
			dialog.Dialog {
				open = ask,
				title = ui.t("gallery.pages.overlays.rename.title"),
				confirm = { label = ui.t("gallery.pages.overlays.rename.action") },
				TextField {
					value = name,
					placeholder = ui.t("gallery.pages.overlays.components"),
					w_full = true,
					autofocus = true,
					name = ui.t("gallery.pages.overlays.rename.name"),
				},
			},
			-- @bodyshell-example-end
			-- @bodyshell-example confirm-dialog
			ConfirmDialog {
				open = discard,
				title = ui.t("gallery.pages.overlays.discard.title", { n = 3 }),
				-- File names are data, the same in every language.
				body = ui.t("gallery.pages.overlays.discard.body", {
					first = "badge.luau",
					second = "tokens.luau",
					third = "zeron-dark.json",
				}),
				tone = "danger",
				confirm = { label = ui.t("gallery.pages.overlays.discard.confirm") },
			},
			-- The branch's name is data: the word to type is the same in every
			-- language.
			ConfirmDialog {
				open = delete,
				title = ui.t("gallery.pages.overlays.delete.title", { branch = "feature/components" }),
				body = ui.t("gallery.pages.overlays.delete.body"),
				tone = "danger",
				size = "md",
				confirm_text = "feature/components",
				confirm = { label = ui.t("gallery.pages.overlays.delete.action") },
			},
			-- @bodyshell-example-end
			dialog.Sheet {
				open = sheet,
				title = ui.t("gallery.pages.overlays.pull_request.title"),
				description = ui.t("gallery.pages.overlays.pull_request.description", { branch = "feature/components" }),
				foot = ui.row {
					gap = "$space.2",
					Button { ui.t("gallery.pages.overlays.pull_request.cancel"), tone = "secondary", on_click = ui.set(sheet, false) },
					Button { ui.t("gallery.pages.overlays.pull_request.create"), on_click = ui.set(sheet, false) },
				},
				TextField { value = title, label = ui.t("gallery.pages.overlays.pull_request.title_field"), w_full = true },
				TextArea {
					value = body,
					label = ui.t("gallery.pages.overlays.pull_request.body_field"),
					placeholder = ui.t("gallery.pages.overlays.pull_request.body_placeholder"),
					rows = 5,
					max_rows = 14,
					w_full = true,
				},
				Select {
					value = base,
					label = ui.t("gallery.pages.overlays.pull_request.base"),
					w_full = true,
					options = { { value = "main", label = "main" }, { value = "release/0.3", label = "release/0.3" } },
				},
				Checkbox {
					value = draft,
					label = ui.t("gallery.pages.overlays.pull_request.draft"),
					description = ui.t("gallery.pages.overlays.pull_request.draft_hint"),
				},
			},
			dialog.Sheet {
				open = bottom,
				title = ui.t("gallery.pages.overlays.bottom.title"),
				side = "bottom",
				size = 300,
				-- A run's output is data, as a terminal shows it.
				ui.text { "check: types … ok\ncheck: style … ok", font = "$font.mono", text_size = "$font.size.sm", color = "$text.secondary", wrap = true },
			}
		)
	end,
}
