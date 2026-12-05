-- The app's pages: what the sidebar lists and the window shows. A page is a
-- file under pages/ returning { id, title, about?, demo }: `title` a string
-- or a message (`ui.t`), `about` a line under the title bar saying what the
-- page is for, `demo` the function that builds it.
--
-- To add a page: write pages/<name>.luau, then list it in a group below (or
-- in `foot`, the rows pinned under the list).
--
-- Each page loads on its own (the pattern of Zeron's workbench, apps/zgx/ui/
-- demos/primitives.luau, MIT): one that fails to load, a slip mid-edit, shows
-- what went wrong in its place and the rest of the app carries on.

export type Page = {
	id: string,
	title: string | Message,
	about: (string | Message)?,
	demo: () -> Node,
}
export type Group = { title: string | Message, pages: { Page } }

local function page(id: string, load: () -> any): Page
	local ok, result = pcall(load)
	if ok and type(result) == "table" then
		return result
	end
	return {
		id = id,
		title = id,
		about = ui.t("app.shell.page_failed"),
		demo = function()
			return ui.text { tostring(result), literal = true, wrap = true, font = "$font.mono", text_size = "$font.size.sm", color = "$danger" }
		end,
	}
end

local M = {}

M.groups = {
	{
		title = ui.t("app.groups.start"),
		pages = {
			page("home", function()
				return require("@pages/home")
			end),
		},
	},
	-- @bodyshell:if gallery
	{
		title = ui.t("gallery.groups.foundations"),
		pages = {
			page("type", function()
				return require("@pages/type")
			end),
			page("palette", function()
				return require("@pages/palette")
			end),
		},
	},
	{
		title = ui.t("gallery.groups.actions"),
		pages = {
			page("buttons", function()
				return require("@pages/buttons")
			end),
			page("icon-button", function()
				return require("@pages/icon_button")
			end),
			page("menu", function()
				return require("@pages/menu")
			end),
			page("dropdown", function()
				return require("@pages/dropdown")
			end),
		},
	},
	{
		title = ui.t("gallery.groups.input"),
		pages = {
			page("text_field", function()
				return require("@pages/text_field")
			end),
			page("text_area", function()
				return require("@pages/text_area")
			end),
			page("search_field", function()
				return require("@pages/search_field")
			end),
			page("checkbox", function()
				return require("@pages/checkbox")
			end),
			page("choices", function()
				return require("@pages/choices")
			end),
			page("toggles", function()
				return require("@pages/toggles")
			end),
			page("list", function()
				return require("@pages/list")
			end),
		},
	},
	{
		title = ui.t("gallery.groups.display"),
		pages = {
			page("surfaces", function()
				return require("@pages/surfaces")
			end),
			page("tabs", function()
				return require("@pages/tabs")
			end),
			page("table", function()
				return require("@pages/table")
			end),
			page("badges", function()
				return require("@pages/badges")
			end),
			page("notices", function()
				return require("@pages/notices")
			end),
			page("feedback", function()
				return require("@pages/feedback")
			end),
			page("collapsible", function()
				return require("@pages/collapsible")
			end),
			page("separator", function()
				return require("@pages/separator")
			end),
			page("overlays", function()
				return require("@pages/overlays")
			end),
			page("glass", function()
				return require("@pages/glass")
			end),
		},
	},
	-- @bodyshell:end
} :: { Group }

-- Pinned at the sidebar's foot.
M.foot = {
	page("appearance", function()
		return require("@pages/appearance")
	end),
	page("about", function()
		return require("@pages/about")
	end),
} :: { Page }

-- Every page by id, and the first one (where the window opens).
M.by_id = {} :: { [string]: Page }
for _, group in M.groups do
	for _, p in group.pages do
		M.by_id[p.id] = p
	end
end
for _, p in M.foot do
	M.by_id[p.id] = p
end
M.first = "home"

-- A title or a line as a string, now (in a binding it follows the locale).
function M.words(v: (string | Message)?): string
	if v == nil then
		return ""
	elseif type(v) == "string" then
		return v
	end
	return (v :: any):get()
end

return M
