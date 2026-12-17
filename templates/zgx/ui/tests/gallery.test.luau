-- The gallery driven as a person would, headless: `zgx test ui` runs it
-- (README, "Testing the interface"). A tooltip shows on keyboard focus and
-- as the pointer rests, and Escape hides it; an icon button's follows a
-- change of language; every gallery page builds in English and in French,
-- its words all found.

-- The gallery's pages, as ui/shell/pages.luau lists them.
local PAGES = {
	"type",
	"palette",
	"buttons",
	"icon-button",
	"menu",
	"dropdown",
	"text_field",
	"text_area",
	"search_field",
	"checkbox",
	"choices",
	"toggles",
	"list",
	"surfaces",
	"tabs",
	"table",
	"badges",
	"notices",
	"feedback",
	"collapsible",
	"separator",
	"overlays",
	"glass",
}

-- The words of the tooltip showing, nil when none shows. A tooltip that has
-- shown stays in the tree, hidden, once it goes. (The tree cuts a long
-- text short: compare its start.)
local function showing(app): string?
	local lines = string.split(app:tree(), "\n")
	for i, line in lines do
		if string.find(line, 'dialog "Tooltip"', 1, true) and not string.find(line, "hidden%s*$") then
			local words = lines[i + 1] and string.match(lines[i + 1], 'text "([^"]*)"')
			return words or ""
		end
	end
	return nil
end

-- The focused node's line in the tree, nil when nothing has focus.
local function focused(app): string?
	return string.match(app:tree(), "([^\n]*) focused")
end

-- Tab until `name` has focus; false if it never does.
local function tab_to(app, name: string): boolean
	for _ = 1, 120 do
		app:key("Tab")
		local line = focused(app)
		if line and string.find(line, `"{name}"`, 1, true) then
			return true
		end
	end
	return false
end

-- Frames until a tooltip shows, two seconds at most.
local function until_shown(app): string?
	for _ = 1, 120 do
		local words = showing(app)
		if words then
			return words
		end
		app:frames(1)
	end
	return nil
end

local function overlays(language: string)
	local app = mount()
	app:set_state("language", language)
	app:set_state("page", "overlays")
	app:frames(5)
	return app
end

test("a tooltip shows on keyboard focus and hides with Escape", function()
	local app = overlays("en")
	expect(showing(app)).to_be_nil()
	expect(tab_to(app, "Point at me")).to_be(true)
	expect(until_shown(app)).to_contain("Shown as the pointer rests on it")
	app:key("Escape")
	app:frames(2)
	expect(showing(app)).to_be_nil()
	expect(focused(app)).to_contain('"Point at me"')
	-- The icon button's label is its tooltip.
	app:key("Tab")
	expect(focused(app)).to_contain('"Settings"')
	expect(until_shown(app)).to_be("Settings")
	app:key("Escape")
	app:frames(2)
	expect(showing(app)).to_be_nil()
end)

test("a tooltip shows as the pointer rests on its control", function()
	local app = overlays("en")
	app:hover('"Point at me"')
	expect(until_shown(app)).to_contain("Shown as the pointer rests on it")
	app:key("Escape")
	app:frames(2)
	expect(showing(app)).to_be_nil()
end)

test("an icon button's tooltip follows a change of language", function()
	local app = overlays("en")
	expect(tab_to(app, "Point at me")).to_be(true)
	app:key("Tab")
	expect(focused(app)).to_contain('"Settings"')
	expect(until_shown(app)).to_be("Settings")
	app:key("Escape")
	app:frames(2)
	-- The language changes under the page, which is not built again (only
	-- a move to another page builds one): the same button, focused still,
	-- its name and its tooltip now in French.
	app:set_state("language", "fr")
	app:frames(3)
	expect(focused(app)).to_contain('"Réglages"')
	app:hover('"Réglages"')
	expect(until_shown(app)).to_be("Réglages")
end)

test("a tooltip speaks French", function()
	local app = overlays("fr")
	expect(tab_to(app, "Survolez-moi")).to_be(true)
	expect(until_shown(app)).to_contain("Affichée quand le pointeur s'y pose")
	app:key("Escape")
	app:frames(2)
	expect(showing(app)).to_be_nil()
end)

test("navigation still lands on the last page without movement or glass", function()
	local app = mount()
	app:set_state("language", "en")
	app:set_state("motion_reduce", true)
	app:set_state("frosted", false)
	for _, id in { "palette", "buttons", "overlays" } do
		app:set_state("page", id)
		app:frames(1)
	end
	app:frames(4)
	expect(app:error()).to_be_nil()
	expect(app:tree()).to_contain("Point at me")
	expect(app:state("page")).to_be("overlays")
	expect(app:command("bodyshell.toggle_sidebar")).to_be(true)
	expect(app:state("nav_w")).to_be(0)
	expect(app:command("bodyshell.toggle_sidebar")).to_be(true)
	expect(app:state("nav_w")).to_be(app:state("sidebar_w"))
	expect(app:state("page")).to_be("overlays")
	expect(app:command("bodyshell.appearance")).to_be(true)
	app:frames(4)
	expect(app:state("page")).to_be("appearance")
	local settled = app:tree()
	app:frames(12)
	expect(app:tree()).to_be(settled)
end)

test("every gallery page builds in English and French, its words all found", function()
	local app = mount()
	for _, language in { "en", "fr" } do
		app:set_state("language", language)
		for _, id in PAGES do
			app:set_state("page", id)
			app:frames(3)
			local tree = app:tree()
			expect(app:error()).to_be_nil()
			-- A page that fails to build shows its error in its place.
			for line in string.gmatch(tree, "[^\n]+") do
				if string.find(line, "%.luau:%d+:") and not string.find(line, "lint[", 1, true) then
					error(`{language} {id}: {line}`)
				end
			end
			-- A message missing from the locale files shows its key. (One
			-- missing in French only shows the English words:
			-- scripts/check-messages.mjs finds that one.)
			local key = string.match(tree, "gallery%.pages%.[%w_%.%-]+")
			if key then
				error(`{language} {id}: no message {key}`)
			end
		end
	end
end)
