-- Where the window is: the page shown, kept across launches. A page moves
-- the window with `nav.go("appearance")`; app.luau keeps the router and this
-- state in step, so back and forward (⌘[ and ⌘], the title bar's arrows)
-- step through the pages visited.

local M = {}

M.page = ui.persist("page", "home")

function M.go(id: string)
	M.page:set(id)
end

return M
