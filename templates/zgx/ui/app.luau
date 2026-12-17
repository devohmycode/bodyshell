-- Bodyshell: the window's entry. The design lint first (before anything
-- builds), then the design system's themes, then the window: a sidebar of
-- pages that folds away, the page in a card set into the window, and the
-- title bar over both (the sidebar's toggle, back and forward, and the
-- page's own controls at its other end).
--
-- The window's frame is Zeron's (https://github.com/zeronsh/zeron, MIT):
-- its design system workbench's (apps/zgx/ui/gallery.luau: the sidebar, its
-- edge, the pages and their router) with its main window's look
-- (apps/zgx/ui/screens/shell: the title bar, the card, the window's glass).
--
-- Save any file under ui/ while the app runs and the window reloads.

ui.theme.strict("warn")
local ds = require("@ds")
ds.setup()
-- The scheme and the language chosen, before anything builds.
local prefs = require("@shell/prefs")
local nav = require("@shell/nav")
local pages = require("@shell/pages")
local MenuAt = require("@ds/menu_at")
local ContextMenu = require("@ds/context_menu")

local motion = ds.motion
local TitleBar = ds.TitleBar

-- The top bar's height (the title bar's line is inside it), the window's
-- edge round the card, and the gap between the sidebar and the card
-- (`zeron.inset.gap`, ds/tokens).
local BAR = 42
local EDGE = 5
local INSET = (ui.theme.get("zeron.inset.gap") :: number?) or 4
-- The page's own inset in its card: its title on the bar stands over it.
local PAGE_PAD = (ui.theme.get("space.6") :: number?) or 32
-- The sidebar's width as its edge is dragged (kept across launches): no
-- narrower than its rows read, and always leaving the page this much.
local SIDEBAR_W, SIDEBAR_MIN, PAGE_MIN = 220, 160, 320

local collapsed = ui.persist("sidebar_collapsed", false)
local sidebar_w = ui.persist("sidebar_w", SIDEBAR_W)
-- The width it shows at: its width, or 0 folded away; eased as it shows or
-- hides (ds/motion's column), followed at once as its edge is dragged.
local nav_w = ui.state("nav_w", if collapsed:peek() then 0 else sidebar_w:peek())
local function show_sidebar(open: boolean)
	collapsed:set(not open)
	local target = if open then sidebar_w:peek() else 0
	anime.animate(nav_w, motion.column(nav_w:peek(), target))
end
local function toggle_sidebar()
	show_sidebar(collapsed:peek())
end

local root = ui.ref()

-- Where the window is: a route per page. ⌘[ and ⌘] step back and forward
-- through the pages visited, as do the title bar's arrows, the mouse's back
-- and forward buttons and a trackpad's swipe over the page.
local ROUTES: { [string]: string } = {}
for id in pages.by_id do
	ROUTES[id] = `/{id}`
end
local router = ui.router {
	routes = ROUTES,
	initial = ROUTES[nav.page:peek()] or ROUTES[pages.first],
	scheme = "bodyshell",
}
local function current(): string
	return router.route:get().name
end
-- `nav.page` follows the route, so the page is kept across launches; set
-- from a page (`nav.go`), it moves the route.
ui.effect(function()
	local id = router.route:get().name
	if nav.page:peek() ~= id then
		nav.page:set(id)
	end
end)
ui.effect(function()
	local id = nav.page:get()
	if pages.by_id[id] and router.route:peek().name ~= id then
		router.navigate(id)
	end
end)

-- The window's shortcuts. (A command's title is a string, read as the
-- scripts load: it follows a change of language at the next launch.)
local window_commands = {
	toggle_sidebar = toggle_sidebar,
	appearance = function()
		nav.go("appearance")
	end,
}
ui.command {
	id = "bodyshell.toggle_sidebar",
	title = ui.t("ds.title_bar.toggle_sidebar"):get(),
	key = "cmd+b",
	run = window_commands.toggle_sidebar,
}
ui.command {
	id = "bodyshell.appearance",
	title = ui.t("app.pages.appearance"):get(),
	key = "cmd+,",
	run = window_commands.appearance,
}

-- A page's row in the sidebar.
local function nav_row(p: pages.Page): Node
	local function open()
		router.navigate(p.id)
	end
	local row = ds.Surface {
		selected = function()
			return current() == p.id
		end,
		on_click = open,
		depth = "flat",
		rounded = "$radius.md",
		px = "$space.2",
		py = "$space.1",
		ds.Text { p.title },
	}
	return ContextMenu {
		w_full = true,
		ring = "$radius.md",
		label = p.title,
		items = function()
			local entries: { MenuAt.Entry } = {
				{ label = p.title, on_select = open, checked = function() return current() == p.id end },
				{ separator = true },
				{ label = ui.t("ds.title_bar.toggle_sidebar"), on_select = window_commands.toggle_sidebar },
			}
			if p.id ~= "appearance" then
				table.insert(entries, { label = ui.t("app.pages.appearance"), on_select = window_commands.appearance })
			end
			return entries
		end,
		row,
	}
end

-- The sidebar: the groups and their pages, and under them the pages pinned
-- at its foot.
local function sidebar(): Node
	local items: { Node } = {}
	for i, group in pages.groups do
		table.insert(
			items,
			ds.SectionTitle {
				group.title,
				px = "$space.2",
				mt = if i == 1 then nil else "$space.3",
				mb = "$space.1",
			}
		)
		for _, p in group.pages do
			table.insert(items, nav_row(p))
		end
	end
	local foot: { Node } = {}
	for _, p in pages.foot do
		table.insert(foot, nav_row(p))
	end
	return ui.column {
		id = "sidebar",
		w = function()
			return nav_w:get()
		end,
		h_full = true,
		shrink = 0,
		-- (Its content keeps its width as it folds: this edge clips it.)
		overflow = "hidden",
		-- Its empty top drags the window too; only its rows take the pointer.
		pointer_events = "none",
		ui.column {
			w = function()
				return sidebar_w:get()
			end,
			h_full = true,
			-- Under the title bar: the window's buttons and the bar's controls
			-- sit here (and it drags the window).
			ui.div { h = BAR, shrink = 0 },
			-- The pages scroll when they run past the window, each end fading
			-- only while there is more that way.
			ui.scroll {
				w_full = true,
				grow = 1,
				fade = { 16, 16 },
				fade_overflow = true,
				-- (The inset inside: a scroll clips inside its own padding.)
				ui.column { w_full = true, px = "$space.3", pb = "$space.3", gap = "$zeron.list.gap", table.unpack(items) },
			},
			ui.column { w_full = true, shrink = 0, px = "$space.3", pt = "$space.2", pb = "$space.3", gap = "$zeron.list.gap", table.unpack(foot) },
		},
	}
end

-- The sidebar's edge: dragged, it resizes the sidebar (and so the page); a
-- hairline lights along it under the pointer and while it is held. The
-- press must land on the edge itself for it to keep the pointer (zgx
-- captures for the node pressed, not its parent), so the hairline takes no
-- pointer of its own.
local GRAB = 10
local function edge(): Node
	local from_x, from_w = 0, 0
	local dragging = ui.state("edge_dragging", false)
	local over = ui.state("edge_over", false)
	return ui.show(
		function()
			return not collapsed:get()
		end,
		ui.div {
			absolute = true,
			-- (Under the bar: its controls keep their clicks.)
			top = BAR,
			bottom = 0,
			w = GRAB,
			left = function()
				return nav_w:get() + INSET / 2 - GRAB / 2
			end,
			cursor = "col_resize",
			items = "center",
			label = ui.t("ds.settings.nav.resize"),
			on_hover = function(inside: boolean)
				over:set(inside)
			end,
			on_press = function(e)
				from_x, from_w = e.x, sidebar_w:peek()
				dragging:set(true)
			end,
			on_pointer_move = function(e)
				if not dragging:peek() then
					return
				end
				local most = math.max(SIDEBAR_MIN, (root.width or 1000) - PAGE_MIN)
				local w = math.clamp(from_w + e.x - from_x, SIDEBAR_MIN, most)
				sidebar_w:set(w)
				nav_w:set(w)
			end,
			on_release = function()
				dragging:set(false)
			end,
			ui.div {
				w = 1,
				h_full = true,
				pointer_events = "none",
				bg = function()
					return if over:get() or dragging:get() then "$border.strong" else "#00000000"
				end,
			},
		}
	)
end

-- How far the card stands from the page column's left: the gap beside the
-- sidebar, or the window's edge once it's folded away (the one going to the
-- other only over the sidebar's last points, so the gap holds as it folds).
local function card_left(): number
	local shown = math.min(nav_w:get(), EDGE)
	return EDGE - (EDGE - INSET) * shown / EDGE
end

-- The title bar's actions' width, kept across a reload of the scripts.
local actions_w = ui.state("titlebar_actions_w", 0)

-- The page's name, on the title bar's line: over the page's own inset, or
-- past the bar's controls while they stand over the card (the sidebar
-- folded away), and clear of the bar's actions and the window's buttons at
-- the right.
local function header(): Node
	return ui.row {
		h = BAR,
		items = "center",
		-- The header is the title bar: its empty space drags the window.
		window_drag = true,
		pl = function(): number
			local inset = card_left() + 1 + PAGE_PAD
			local past_controls = TitleBar.controls_end() + 8 - nav_w:get()
			return ui.raw(math.max(inset, past_controls), "the page's inset, or past the title bar's controls")
		end,
		pr = function(): number
			return ui.raw(TitleBar.actions_right() + actions_w:get() + 12, "clear of the title bar's actions")
		end,
		ds.Text {
			function(): string
				local p = pages.by_id[current()]
				return if p then pages.words(p.title) else ""
			end,
			-- As Zeron's title bar: body size, medium.
			style = "body",
			weight = "$font.weight.medium",
			grow = 1,
		},
	}
end

-- What a page shows when its `demo` fails as it builds: what went wrong, in
-- its place, so the rest of the window carries on.
local function failed(problem: any): Node
	return ui.text { tostring(problem), literal = true, wrap = true, font = "$font.mono", text_size = "$font.size.sm", color = "$danger" }
end

-- Each page as its route shows it: what it is for, then the page itself,
-- rising in as it comes.
local views: { [string]: () -> Node } = {}
for id, p in pages.by_id do
	views[id] = function(): Node
		local view: { [any]: any } = {
			w_full = true,
			px = "$space.6",
			pt = "$space.5",
			pb = "$space.8",
			gap = "$space.6",
		}
		if not motion.reduced_now() then
			view.opacity = 0
			view.on_mount = function(el)
				anime.animate(el, motion.params({ opacity = { 0, 1 }, y = { 6, 0 }, duration = 220, ease = "outQuad" }))
			end
		end
		if p.about then
			table.insert(view, ds.Text { p.about, tone = "secondary", wrap = true })
		end
		local ok, built = pcall(p.demo)
		table.insert(view, if ok then built else failed(built))
		return ui.column(view)
	end
end

-- The page shown, scrolling in its card.
local function content(): Node
	-- The mouse's back and forward buttons and a trackpad's swipe over the
	-- page step the history.
	local function navigate(e)
		if e.direction == "back" then
			router.back()
		else
			router.forward()
		end
	end
	return ui.presence(function(): string
		return current()
	end, function(id: string): Node
		local view = views[id]
		return ui.column {
			w_full = true,
			h_full = true,
			ui.scroll {
				w_full = true,
				grow = 1,
				min_h = 0,
				fade = { 16, 24 },
				fade_overflow = true,
				on_navigate = navigate,
				if view then view() else failed(`No page "{id}".`),
			},
		}
	end, { w_full = true, h_full = true })
end

-- The page's column: its card set into the window under the title bar, the
-- page's name over it on the bar's line.
local function page(): Node
	return ui.overlay {
		id = "page",
		grow = 1,
		min_w = 0,
		h_full = true,
		ui.column {
			id = "page-card",
			absolute = true,
			-- (Insets take points, not spacing tokens.)
			left = card_left,
			right = EDGE,
			top = BAR,
			bottom = EDGE,
			overflow = "hidden",
			-- A card lifted off the window: its fill, its hairline, its corner
			-- (concentric with the window's where the host says what it is).
			bg = "$zeron.inset.bg",
			border = 1,
			border_color = "$zeron.inset.edge",
			rounded = "$zeron.inset.radius",
			content(),
		},
		ui.div { absolute = true, left = 0, right = 0, top = 0, header() },
	}
end

-- The title bar: the design system's (the window's buttons, the sidebar's
-- toggle, back and forward, at Zeron's places), over the window's top. At
-- its other end, the app's own controls: light or dark, and Appearance.
local function title_bar(): Node
	local size = ds.island.metrics().control
	local actions = ui.row {
		id = "titlebar-actions",
		items = "center",
		gap = "$zeron.island.gap",
		ds.IconButton {
			id = "titlebar-scheme",
			label = ui.t("app.shell.toggle_scheme"),
			tooltip_side = "bottom",
			w = size,
			h = size,
			tone = "bar",
			icon = function(): any
				return if prefs.dark() then "sun" else "moon"
			end,
			on_click = prefs.toggle_scheme,
		},
		ds.IconButton {
			id = "titlebar-appearance",
			label = ui.t("app.pages.appearance"),
			tooltip_side = "bottom",
			w = size,
			h = size,
			tone = "bar",
			icon = "palette",
			lit = function(): boolean
				return current() == "appearance"
			end,
			on_click = window_commands.appearance,
		},
	}
	return ui.div {
		id = "titlebar",
		absolute = true,
		left = 0,
		right = 0,
		top = 0,
		-- (Over the sidebar's top and the page's: the pointer goes through to
		-- them, but for the bar's own controls.)
		pointer_events = "none",
		TitleBar {
			collapsed = collapsed,
			on_toggle = toggle_sidebar,
			-- (An island of glass gathers behind the controls only over
			-- artwork: here they stand on the window's top.)
			island = function(): boolean
				return false
			end,
			can_back = function(): boolean
				return router.can_back:get()
			end,
			can_forward = function(): boolean
				return router.can_forward:get()
			end,
			on_back = router.back,
			on_forward = router.forward,
			actions = actions,
			actions_width = actions_w,
		},
	}
end

return ui.overlay {
	id = "bodyshell",
	ref = root,
	w_full = true,
	h_full = true,
	-- The accent, the text size and the fonts chosen (Appearance), worn over
	-- the theme: nothing for the theme's own.
	theme = function()
		return ds.look.window_theme()
	end,
	bg = ds.material.pick("$background", "$zeron.window"),
	-- The title bar's strip: it moves the window.
	ui.div { id = "window-drag", absolute = true, left = 0, right = 0, top = 0, h = BAR, window_drag = true },
	ui.row {
		w_full = true,
		h_full = true,
		sidebar(),
		page(),
	},
	edge(),
	title_bar(),
	-- What's said for a moment (a toast): over everything, once for the
	-- window.
	ds.toast.Host {},
	-- A link's context menu (ds/menu_at), once for the window.
	MenuAt.Host {},
}
