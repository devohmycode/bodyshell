-- Progress: how far along something is, as a bar (a push uploading, an
-- index building). Given a value from 0 to 1 it fills to it, easing as it
-- moves; given none it says work of unknown size is going on: its stretch
-- sweeps across. It draws on the switch's translucent groove, filled in a
-- tone's ink (the accent's by default). The ring is ds/spinner.
--
-- `ProgressBar { value = fraction }`, `ProgressBar {}` (indeterminate).

local motion = require("@self/motion")
local common = require("@self/progress_common")

local M = {}

export type Tone = common.Tone
export type Value = common.Value
export type ToneValue = common.ToneValue

export type BarProps = {
	value: Value,
	tone: ToneValue?,
	-- Its thickness: thin (a list row's, 3) or regular (4) or thick (6).
	size: ("thin" | "regular" | "thick")?,
	label: Label?,
	w: number?,
	w_full: boolean?,
	grow: number?,
}

local THICK = { thin = 3, regular = 4, thick = 6 }

M.ProgressBar = ui.component(function(props: BarProps): Node
	local h = THICK[props.size or "regular"]
	local get = common.reader(props.value)
	local track = ui.ref()
	local indeterminate = props.value == nil
	local fill: Node
	if indeterminate then
		-- The stretch: two-fifths of the track, sweeping from beyond its
		-- start to beyond its end, eased so it lingers at neither.
		local sweep: any = nil
		fill = ui.div {
			absolute = true,
			left = 0,
			top = 0,
			h = h,
			w = "40%",
			rounded = "$radius.full",
			bg = if type(props.tone) == "function"
				then function()
					return common.ink(props.tone)
				end
				else common.ink(props.tone),
			on_resize = function(_size, el)
				local w = track.width or 0
				if sweep then
					sweep:cancel()
				end
				-- (Still, with motion reduced: it says it's busy without moving.)
				if motion.reduced_now() then
					return
				end
				sweep = anime.animate(el, { x = { -w * 0.4, w }, duration = 1400, ease = "inOut(2)", loop = true })
			end,
		}
		ui.on_cleanup(function()
			if sweep then
				sweep:cancel()
			end
		end)
	else
		fill = ui.div {
			absolute = true,
			left = 0,
			top = 0,
			h = h,
			rounded = "$radius.full",
			bg = if type(props.tone) == "function"
				then function()
					return common.ink(props.tone)
				end
				else common.ink(props.tone),
			w = motion.tween(ui.computed(function(): number
				return math.clamp(get() or 0, 0, 1) * (track.width or 0)
			end), { duration = 300, ease = "out(3)" }),
		}
	end
	return ui.div {
		ref = track,
		role = "status",
		label = function()
			local v = get()
			return common.said(props.label, v)
		end,
		relative = true,
		overflow = "hidden",
		h = h,
		w = if props.w_full or props.grow then nil else (props.w or 240),
		w_full = props.w_full,
		grow = props.grow,
		rounded = "$radius.full",
		bg = "$zeron.switch.track",
		fill,
	}
end)

return M
