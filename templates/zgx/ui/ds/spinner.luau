-- A spinner: a progress ring (a check running, a clone in a row's
-- corner). Given a value from 0 to 1 its arc fills to it, easing as it
-- moves; given none it says work of unknown size is going on: the arc runs
-- round, growing and shrinking. It draws on the switch's translucent
-- groove, filled in a tone's ink (the accent's by default). The bar is
-- ds/progress.
--
-- `ProgressRing { value = fraction, size = 16 }`, `ProgressRing {}`.

local common = require("@self/progress_common")

export type RingProps = { value: common.Value, tone: common.ToneValue?, size: number?, label: Label? }

-- The ring, drawn per pixel: a faint full circle (the groove) and an arc
-- of the ink over it with round ends, from the top, clockwise.
-- params[0]: the ink (zgx resolves a theme token only in a shader's first
-- parameter); params[1]: the fraction (or, spinning, nothing: the time
-- moves it), whether it spins, the stroke (points), the groove's strength.
local ARC = [[
fn zp_arc(d:vec2<f32>,R:f32,c:f32,ha:f32,hw:f32)->f32 {
 var th=degrees(atan2(d.x,-d.y));
 var da=th-c; da=da-360.*round(da/360.);
 if abs(da)<=ha { return abs(length(d)-R)-hw; }
 let e=radians(c+sign(da)*ha);
 return length(d-vec2(sin(e),-cos(e))*R)-hw;
}
fn fill(input:FillInput)->vec4<f32> {
 let ink=input.params[0];
 let q=input.params[1];
 let hw=q.z*.5;
 let d=input.p-input.size*.5;
 let R=min(input.size.x,input.size.y)*.5-hw;
 let groove=clamp(.5-(abs(length(d)-R)-hw)*input.scale,0.,1.)*q.w;
 var c=0.; var ha=0.;
 if q.y>.5 {
  let t=input.time;
  let len=30.+240.*(.5-.5*cos(t*2.4));
  c=t*300.+len*.5;
  ha=len*.5;
 } else {
  let v=clamp(q.x,0.,1.);
  ha=v*180.; c=ha;
 }
 var arc=0.;
 if ha>.01 { arc=clamp(.5-zp_arc(d,R,c,ha,hw)*input.scale,0.,1.); }
 return vec4(ink.rgb,ink.a*max(arc,groove));
}
]]
local STILL = ui.shader(ARC)
local SPIN = ui.shader(ARC, { fps = 60 })

return ui.component(function(props: RingProps): Node
	local size = props.size or 16
	local get = common.reader(props.value)
	local spin = props.value == nil
	-- The stroke: an eighth of the ring, never under a point and a half.
	local stroke = math.max(1.5, size / 8)
	-- How strong the groove shows: the ink at this.
	local GROOVE = 0.18
	local ring = ui.ref()
	-- The arc eases to each new value (its fraction is shaderParam4:
	-- params[1].x).
	if not spin then
		ui.effect(function()
			local v = get() or 0
			local el = ring:get()
			if el then
				anime.animate(el, { shaderParam4 = v, duration = 300, ease = "out(3)" })
			end
		end)
	end
	return ui.div {
		w = size,
		h = size,
		shrink = 0,
		role = "status",
		label = function()
			local v = get()
			return common.said(props.label, v)
		end,
		bg_shader = if spin then SPIN else STILL,
		shader_params = { common.ink(props.tone), { get() or 0, if spin then 1 else 0, stroke, GROOVE } },
		ref = ring,
	}
end)
