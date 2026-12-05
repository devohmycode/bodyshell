-- Appearance: how the app looks, each setting kept across launches and
-- applied at once. Zeron's own settings (apps/zgx/ui/screens/settings/
-- appearance.luau and general.luau's Language, MIT), without the ones made
-- for its chats (wallpaper, conversation width, math).
--
-- Where each setting lives:
--   the scheme and the language     shell/prefs
--   accent, text size, fonts        ds.look
--   frosted glass                   ds.material
--   Reduce motion                   ds.motion

local ds = require("@ds")
local prefers = require("@ds/prefers")
local prefs = require("@shell/prefs")

-- The fonts installed on this computer (src/fonts.rs: `{ { family, mono }
-- }`, by name), asked for once a font picker opens; nil until they come.
local installed = ui.state("installed_fonts", nil :: { { family: string, mono: boolean } }?)
local asked = false
local function ask_fonts()
	if asked then
		return
	end
	asked = true
	local ok, promise = pcall(ui.call, "fonts.list")
	if not ok then
		-- (A host without the action: the theme's own font alone.)
		installed:set({})
		return
	end
	promise:after(function(list: any)
		installed:set(if type(list) == "table" then list else {})
	end, function()
		-- (Asked again as a picker next opens.)
		asked = false
		installed:set({})
	end)
end

-- A font picker (the interface's, or code's, which lists monospaced fonts
-- alone): the theme's own first ("Default (Geist)", its value ""), then this
-- computer's, searched by name. One chosen but no longer installed stays
-- listed, so the picker still says what's chosen (the theme's own draws).
local function font_picker(kind: "interface" | "code", value: State<string>, label: Message): Node
	local token = if kind == "code" then "font.mono" else "font.sans"
	local fallback = if kind == "code" then "Geist Mono" else "Geist"
	return ds.Dropdown {
		value = value :: any,
		label = label,
		width = 280,
		search = ui.t("app.appearance.font_search"),
		on_open = ask_fonts,
		items = function(): { any }
			local chosen = value:get()
			local own = ui.theme.get(token)
			local out: { any } = {
				{ value = "", label = ui.t("app.appearance.font_default", { name = if type(own) == "string" and own ~= "" then own else fallback }):get() },
			}
			local listed = chosen == ""
			for _, font in installed:get() or {} do
				if kind == "interface" or font.mono then
					table.insert(out, { value = font.family, label = font.family })
					listed = listed or font.family == chosen
				end
			end
			if not listed then
				table.insert(out, 2, { value = chosen, label = chosen })
			end
			return out
		end,
		empty = function(_query: string): any
			return { title = ui.t("app.appearance.font_none") }
		end,
	}
end

return {
	id = "appearance",
	title = ui.t("app.pages.appearance"),
	demo = function()
		return ds.Settings.Page {
			title = ui.t("app.appearance.title"),
			description = ui.t("app.appearance.description"),
			ds.Settings.Section {
				ds.Settings.Group {
					ds.Settings.Row {
						label = ui.t("app.appearance.scheme.label"),
						description = ui.t("app.appearance.scheme.description"),
						control = ds.Segmented {
							value = prefs.scheme,
							label = ui.t("app.appearance.scheme.label"),
							options = {
								{ value = "system", label = ui.t("app.appearance.scheme.system") },
								{ value = "light", label = ui.t("app.appearance.scheme.light") },
								{ value = "dark", label = ui.t("app.appearance.scheme.dark") },
							} :: any,
						},
					},
					-- The accent: the theme's own, or one of the presets, the
					-- whole window wearing it (ds.look).
					ds.Settings.Row {
						label = ui.t("app.appearance.accent.label"),
						description = function(): string
							return ds.look.find(ds.look.accent:get()).label
						end,
						control = ds.AppearancePicker.Accents { value = ds.look.accent },
					},
					ds.Settings.Row {
						label = ui.t("app.appearance.glass.label"),
						description = ui.t("app.appearance.glass.description"),
						control = ds.Switch { value = ds.material.frosted, label = ui.t("app.appearance.glass.label") },
					},
					-- The accent in more places (ds.look `accented`).
					ds.Settings.Row {
						label = ui.t("app.appearance.accented.label"),
						description = ui.t("app.appearance.accented.description"),
						control = ds.Switch { value = ds.look.accented, label = ui.t("app.appearance.accented.label") },
					},
				},
			},
			-- Every move the app makes asks ds/motion: on, they land at once.
			ds.Settings.Section {
				title = ui.t("app.appearance.motion"),
				ds.Settings.Group {
					ds.Settings.Row {
						label = ui.t("app.appearance.reduce_motion.label"),
						description = function(): string
							if prefers.reduced_motion:get() then
								return ui.t("app.appearance.reduce_motion.system_on"):get()
							end
							return ui.t("app.appearance.reduce_motion.description"):get()
						end,
						control = ds.Switch { value = ds.motion.reduce, label = ui.t("app.appearance.reduce_motion.label") },
					},
				},
			},
			ds.Settings.Section {
				title = ui.t("app.appearance.fonts"),
				ds.Settings.Group {
					-- The interface's font and code's (ds.look): the window's
					-- font tokens, so everything set in them follows at once.
					ds.Settings.Row {
						label = ui.t("app.appearance.interface_font.label"),
						description = ui.t("app.appearance.interface_font.description"),
						control = font_picker("interface", ds.look.interface_font, ui.t("app.appearance.interface_font.label")),
					},
					-- The interface's text: every size and line height scaled
					-- from the body's (ds.look).
					ds.Settings.Row {
						label = ui.t("app.appearance.text_size.label"),
						description = ui.t("app.appearance.text_size.description"),
						control = ds.Select {
							value = ds.look.text_size,
							name = ui.t("app.appearance.text_size.label"),
							w = 132,
							-- (Read in the locale shown: they follow it.)
							options = function(): { any }
								local out = {}
								for _, n in ds.look.TEXT_SIZES do
									table.insert(out, { value = n, label = (if n == 13 then ui.t("app.appearance.pt_default", { n = n }) else ui.t("app.appearance.pt", { n = n })):get() })
								end
								return out
							end,
						},
					},
					ds.Settings.Row {
						label = ui.t("app.appearance.code_font.label"),
						description = ui.t("app.appearance.code_font.description"),
						control = font_picker("code", ds.look.code_font, ui.t("app.appearance.code_font.label")),
					},
				},
			},
			ds.Settings.Section {
				title = ui.t("app.appearance.language.title"),
				ds.Settings.Group {
					ds.Settings.Row {
						label = ui.t("app.appearance.language.label"),
						description = function(): string
							return if prefs.language:get() == "system"
								then ui.t("app.appearance.language.system"):get()
								else ui.t("app.appearance.language.chosen"):get()
						end,
						control = ds.Select { value = prefs.language, name = ui.t("app.appearance.language.label"), w = 180, options = prefs.language_options },
					},
				},
			},
		}
	end,
}
