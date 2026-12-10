-- The page of every component (showcase.luau), driven headless by
-- `zgx test ui`: it builds in English and in French with no error and with
-- all the components' words found, its dialogs and a toast open, and the
-- project's own entry (app.luau) builds too.

-- What the tree shows of an error, or of a message missing from the locale
-- files (its key, in the place of its words); nil when nothing is wrong.
local function fault(app): string?
	local err = app:error()
	if err then
		return tostring(err)
	end
	local tree = app:tree()
	for line in string.gmatch(tree, "[^\n]+") do
		if string.find(line, "%.luau:%d+:") and not string.find(line, "lint[", 1, true) then
			return line
		end
	end
	for _, prefix in { "ds", "common", "time", "language" } do
		local key = string.match(tree, `"({prefix}%.[%w_]+[%w_.]*)"`)
		if key then
			return `no message {key}`
		end
	end
	return nil
end

local function settle(app, what: string)
	app:frames(30)
	local wrong = fault(app)
	if wrong then
		error(`{what}: {wrong}`)
	end
end

test("every component builds in English and in French, its words all found", function()
	local app = mount("showcase.luau")
	for _, language in { "en", "fr" } do
		app:set_state("showcase_language", language)
		settle(app, language)
		app:set_state("showcase_dialog", true)
		settle(app, `{language}, the dialog open`)
		app:set_state("showcase_dialog", false)
		app:set_state("showcase_confirm", true)
		settle(app, `{language}, the confirm dialog open`)
		app:set_state("showcase_confirm", false)
		settle(app, `{language}, the dialogs closed`)
	end
	app:click('"Toast"')
	settle(app, "a toast shown")
	expect(app:tree()).to_contain('"Toast"')
end)

test("the project's entry builds", function()
	local app = mount()
	settle(app, "app.luau")
end)
