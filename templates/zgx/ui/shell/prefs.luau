-- The app's own settings, beside the design system's (ds.look: accent, text
-- size, fonts; ds.material: frosted glass; ds.motion: Reduce motion): the
-- colour scheme and the language. Kept across launches and applied as they
-- change, and once as this module loads (the choice of an earlier run).
--
--   prefs.scheme            "system" | "light" | "dark" (a state)
--   prefs.dark()            whether the theme shown is a dark one (tracked)
--   prefs.toggle_scheme()   to the other of light and dark
--   prefs.language          "system" | "en" | "fr" (a state)
--   prefs.language_options  the choices, as a select lists them
--
-- The scheme's logic is Zeron's (apps/zgx/ui/screens/onboarding/actions.luau
-- `apply_scheme`, MIT); the language's is its screens/language.luau.

local palettes = require("@ds/palettes")

local M = {}

M.scheme = ui.persist("scheme", "system")

-- The window's themes are the design system's two (`palettes.scheme`), one
-- per scheme: followed with the system, or one held. The host is told too
-- (src/main.rs `appearance`), so the window's own chrome matches: nil
-- follows the system.
local function apply_scheme(mode: string)
	if mode == "system" then
		ui.theme.follow_system { dark = palettes.scheme.dark, light = palettes.scheme.light }
		-- (A host without the action, a test's: the themes still change.)
		pcall(ui.invoke, "appearance", ui.null)
	else
		ui.theme.follow_system(false)
		ui.theme.current:set(if mode == "dark" then palettes.scheme.dark else palettes.scheme.light)
		pcall(ui.invoke, "appearance", mode == "dark")
	end
end

ui.effect(function()
	apply_scheme(M.scheme:get())
end)

function M.dark(): boolean
	local kind = ui.theme.kind()
	return not (kind == "light" or kind == "high-contrast-light")
end

function M.toggle_scheme()
	M.scheme:set(if M.dark() then "light" else "dark")
end

-- The language: the computer's preferred one ("system", `ui.locale:set(nil)`)
-- or one chosen. Every message (`ui.t`) in the window follows it at once.
-- The words are ui/locales/<locale>.json, English the source. A new
-- language: add its file (named by BCP 47) and list it here, in its own
-- words.
export type Language = { value: string, label: Message }

M.LANGUAGES = {
	{ value = "system", label = ui.t("language.system") },
	{ value = "en", label = ui.t("language.en") },
	{ value = "fr", label = ui.t("language.fr") },
} :: { Language }

-- "system" by default: the computer's preferred language, and English (the
-- source language, src/main.rs) when ui/locales has no file for it.
M.language = ui.persist("language", "system")

ui.effect(function()
	local v = M.language:get()
	ui.locale:set(if v == "system" then nil else v)
end)

-- (Read in the locale shown: a select given this function follows it.)
function M.language_options(): { { value: string, label: string } }
	local out = {}
	for _, l in M.LANGUAGES do
		table.insert(out, { value = l.value, label = l.label:get() })
	end
	return out
end

return M
