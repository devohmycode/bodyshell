-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/notices.luau, MIT).
-- Callouts, banners and toasts. The toasts' stack is the window's own
-- (`ds.toast.Host`, mounted once in app.luau).

local banner = require("@ds/banner")
local toast = require("@ds/toast")
local Button = require("@ds/button")
local kit = require("@pages/kit")

local shown = ui.state("nt_shown", true)

-- File names, branch names, versions and addresses are data, the same in
-- every language: they go into the messages as values.
return {
	id = "notices",
	title = ui.t("gallery.pages.notices.title"),
	about = ui.t("gallery.pages.notices.about"),
	demo = function()
		return kit.page(
			kit.block(
				ui.t("gallery.pages.notices.banners.block"),
				ui.column {
					gap = "$space.2",
					w_full = true,
					-- Across a window or panel, edge to edge (`edge`): square, a
					-- hairline under it.
					banner.Banner {
						edge = true,
						tone = "danger",
						title = ui.t("gallery.pages.notices.banners.unreachable"),
						body = ui.t("gallery.pages.notices.banners.stale"),
						action = { label = ui.t("gallery.pages.notices.banners.retry") },
					},
					banner.Banner {
						edge = true,
						tone = "warning",
						title = ui.t("gallery.pages.notices.banners.behind"),
						action = { label = ui.t("gallery.pages.notices.banners.update") },
						on_dismiss = function() end,
					},
					banner.Banner {
						edge = true,
						tone = "info",
						title = ui.t("gallery.pages.notices.banners.ready", { version = "0.2" }),
						body = ui.t("gallery.pages.notices.banners.restart_to_update"),
						actions = {
							{ label = ui.t("gallery.pages.notices.banners.restart"), primary = true },
							{ label = ui.t("gallery.pages.notices.banners.later") },
						},
					},
					-- Inside a page, among its cards: the same line, rounded.
					banner.Banner {
						tone = "danger",
						title = ui.t("gallery.pages.notices.banners.tests_failed"),
						body = ui.t("gallery.pages.notices.banners.tests_body"),
						action = { label = ui.t("gallery.pages.notices.banners.see_failures") },
					},
				}
			),
			-- @bodyshell-example alert
			kit.block(
				ui.t("gallery.pages.notices.callouts.block"),
				ui.column {
					gap = "$space.3",
					w = 560,
					banner.Callout {
						tone = "info",
						title = ui.t("gallery.pages.notices.callouts.worktree"),
						body = ui.t("gallery.pages.notices.callouts.worktree_body"),
					},
					banner.Callout {
						tone = "warning",
						title = ui.t("gallery.pages.notices.callouts.conflicts"),
						body = ui.t("gallery.pages.notices.callouts.conflicts_body", { a = "tokens.luau", b = "zeron-dark.json" }),
						actions = {
							{ label = ui.t("gallery.pages.notices.callouts.resolve"), primary = true },
							{ label = ui.t("gallery.pages.notices.callouts.open_in_editor") },
						},
					},
					banner.Callout {
						tone = "success",
						title = ui.t("gallery.pages.notices.callouts.signed_in", { email = "ada@example.com" }),
						action = { label = ui.t("gallery.pages.notices.callouts.switch") },
					},
					ui.show(
						function()
							return shown:get()
						end,
						banner.Callout {
							tone = "danger",
							title = ui.t("gallery.pages.notices.callouts.check_failed"),
							body = ui.t("gallery.pages.notices.callouts.type_errors", { file = "badge.luau" }),
							action = { label = ui.t("gallery.pages.notices.show_output") },
							on_dismiss = function()
								shown:set(false)
							end,
						}
					),
					banner.Callout {
						tone = "neutral",
						title = ui.t("gallery.pages.notices.callouts.sync"),
						body = ui.t("gallery.pages.notices.callouts.sync_body"),
					},
				}
			),
			-- @bodyshell-example-end
			-- @bodyshell-example toast
			kit.block(
				ui.t("gallery.pages.notices.toasts.block"),
				kit.row(
					Button {
						ui.t("gallery.pages.notices.toasts.success"),
						tone = "secondary",
						on_click = function()
							toast.show {
								title = ui.t("gallery.pages.notices.toasts.pushed"),
								body = ui.t("gallery.pages.notices.toasts.pushed_body", { branch = "feature/components" }),
								tone = "success",
							}
						end,
					},
					Button {
						ui.t("gallery.pages.notices.toasts.with_action"),
						tone = "secondary",
						on_click = function()
							toast.show {
								title = ui.t("gallery.pages.notices.toasts.deleted"),
								body = "feature/old",
								action = { label = ui.t("gallery.pages.notices.toasts.undo"), run = function() end },
							}
						end,
					},
					Button {
						ui.t("gallery.pages.notices.toasts.warning"),
						tone = "secondary",
						on_click = function()
							toast.show {
								title = ui.t("gallery.pages.notices.toasts.slow"),
								body = ui.t("gallery.pages.notices.toasts.queued"),
								tone = "warning",
							}
						end,
					},
					Button {
						ui.t("gallery.pages.notices.toasts.danger"),
						tone = "secondary",
						on_click = function()
							toast.show {
								title = ui.t("gallery.pages.notices.toasts.save_failed"),
								body = ui.t("gallery.pages.notices.toasts.exit_code"),
								tone = "danger",
								action = { label = ui.t("gallery.pages.notices.show_output"), run = function() end },
							}
						end,
					},
					Button {
						ui.t("gallery.pages.notices.toasts.plain"),
						tone = "ghost",
						on_click = function()
							toast.show { title = ui.t("gallery.pages.notices.toasts.copied") }
						end,
					}
				)
			)
			-- @bodyshell-example-end
		)
	end,
}
