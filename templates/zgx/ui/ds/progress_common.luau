-- What the progress bar (ds/progress) and the progress ring (ds/spinner)
-- share: their tones, how they read a value, the ink they fill in, and
-- what they say to assistive technology.

local control = require("@self/control")
local locale = require("@self/locale")

local M = {}

export type Tone = "accent" | "info" | "success" | "warning" | "danger" | "neutral"
export type Value = (State<number?> | () -> number?)?

function M.reader(v: Value): () -> number?
	if v == nil then
		return function()
			return nil
		end
	elseif type(v) == "function" then
		return v
	end
	return function()
		return (v :: State<number?>):get()
	end
end

-- A tone, or a function of one (a usage meter's, warning then danger as it
-- fills): the bar follows a function as it changes; the ring reads it once.
export type ToneValue = Tone | () -> Tone

function M.ink(tone: ToneValue?): string
	local t: Tone? = if type(tone) == "function" then (tone :: any)() else tone :: any
	if t == nil or t == "accent" then
		return "$zeron.switch.on"
	elseif t == "neutral" then
		return "$text.secondary"
	end
	return `$zeron.tone.{t}.ink`
end

-- What it says to assistive technology: its name (a message too) and how
-- far along, or that it's working ("Progress, 42%"). Read in its label's
-- function, so it follows the locale.
function M.said(label: Label?, v: number?): string
	local name = control.text(label) or locale.s("ds.progress.name")
	if v then
		return locale.s("ds.progress.value", { name = name, percent = math.floor(v * 100 + 0.5) })
	end
	return locale.s("ds.progress.working", { name = name })
end

return M
