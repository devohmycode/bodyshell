-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/menu.luau, MIT).
-- The gallery's Menu page: the pieces every menu is built of (rows,
-- headings, rules, groups, the panel), drawn in place, and one opened from
-- an icon button.

local ds = require("@ds")
local Menu = ds.Menu

local function block(title: string | Message, ...: Child): Node
	return ui.column { gap = "$space.3", ds.SectionTitle { title }, ... }
end

return {
	id = "menu",
	title = ui.t("gallery.pages.menu.title"),
	about = ui.t("gallery.pages.menu.about"),
	demo = function(): Node
		local by = ui.state("menu_by", "project")
		local branch = ui.state("menu_branch", true)
		local pr = ui.state("menu_pr", false)
		local open = ui.state("menu_open", false)
		local function choice(value: string): () -> boolean
			return function(): boolean
				return by:get() == value
			end
		end
		local function panel(): Node
			return Menu.Panel {
				w = "$zeron.menu.width",
				shrink = 0,
				Menu.Group {
					heading = ui.t("gallery.pages.menu.organize"),
					Menu.Row { icon = "folder", label = ui.t("gallery.pages.menu.by_project"), checked = choice("project"), on_click = function() by:set("project") end },
					Menu.Row { icon = "laptop", label = ui.t("gallery.pages.menu.by_device"), checked = choice("device"), on_click = function() by:set("device") end },
					Menu.Row { icon = "list", label = ui.t("gallery.pages.menu.none"), checked = choice("none"), on_click = function() by:set("none") end },
				},
				Menu.Rule {},
				Menu.Group {
					heading = ui.t("gallery.pages.menu.show"),
					Menu.Row { icon = "git-branch", label = ui.t("gallery.pages.menu.branch"), checked = branch, on_click = function() branch:toggle() end },
					Menu.Row { icon = "pull-request", label = ui.t("gallery.pages.menu.pull_request"), checked = pr, on_click = function() pr:toggle() end },
				},
				Menu.Rule {},
				Menu.Group {
					Menu.Row { icon = "copy", label = ui.t("gallery.pages.menu.copy_link"), shortcut = "cmd+shift+c" },
					Menu.Row { icon = "split-columns", label = ui.t("gallery.pages.menu.open_side"), submenu = true },
					Menu.Row { label = ui.t("gallery.pages.menu.no_icon") },
					Menu.Row { icon = "archive-minimalistic", label = ui.t("gallery.pages.menu.archive"), disabled = true },
					Menu.Row { icon = "trash-bin-minimalistic", label = ui.t("gallery.pages.menu.delete"), danger = true },
				},
			}
		end
		local trigger = ds.IconButton {
			icon = "more-horizontal",
			label = ui.t("gallery.pages.menu.open_menu"),
			lit = open,
			on_click = function()
				open:set(true)
			end,
		}
		return ui.column {
			gap = "$space.6",
			-- @bodyshell-example dropdown-menu
			block(ui.t("gallery.pages.menu.in_place"), panel()),
			-- @bodyshell-example-end
			block(
				ui.t("gallery.pages.menu.with_description"),
				Menu.Panel {
					w = 280,
					shrink = 0,
					Menu.Group {
						Menu.Row {
							icon = "folder",
							label = ui.t("gallery.pages.menu.local.label"),
							description = ui.t("gallery.pages.menu.local.description"),
							checked = function() return true end,
						},
						Menu.Row {
							icon = "worktree",
							label = ui.t("gallery.pages.menu.worktree.label"),
							description = ui.t("gallery.pages.menu.worktree.description"),
						},
					},
				}
			),
			-- @bodyshell-example dropdown-menu
			block(
				ui.t("gallery.pages.menu.open"),
				ui.row {
					-- (The popover draws its anchor, the trigger, in place.)
					ui.popover(Menu.panel {
						open = open,
						anchor = trigger,
						placement = { side = "bottom", align = "start", offset = 4 },
						w = "$zeron.menu.width",
						build = function()
							return Menu.Group {
								Menu.Row { icon = "pen", label = ui.t("gallery.pages.menu.rename"), on_click = function() open:set(false) end },
								Menu.Row { icon = "archive-minimalistic", label = ui.t("gallery.pages.menu.archive_all"), on_click = function() open:set(false) end },
								Menu.Row { icon = "trash-bin-minimalistic", label = ui.t("gallery.pages.menu.delete"), danger = true, on_click = function() open:set(false) end },
							}
						end,
					}),
				}
			),
			-- @bodyshell-example-end
		}
	end,
}
