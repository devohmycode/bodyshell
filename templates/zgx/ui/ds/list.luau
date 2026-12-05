-- A list box: items one under another, one of them chosen or several, the
-- choice washed in the theme's accent with a bar at its start. One Tab stop:
-- the arrows, Home and End move among the items (zgx's `focus_group`, as a
-- listbox's), typing an item's first letters goes to it, and Enter or a
-- double click opens it (`on_open`). Alone, the choice follows the keys, as
-- a list box's does. With `multiple`, the keys move without choosing: Space
-- or a click adds the item or takes it away, Shift and a click take the run
-- from the last one clicked, and a check marks each one chosen.
--
-- `List { value = state, label = "Mailboxes", items = { { value = "inbox", label = "Inbox", icon = "inbox", count = 4 }, … } }`.
-- `value` holds the chosen item's value, or with `multiple` a list of them.
-- `h` gives it a height, past which it scrolls.

local Icon = require("@self/icon")
local control = require("@self/control")

-- (An item's label may be a message, `ui.t`, drawn as it is; typing reads
-- it in the locale's words.)
export type Item = { value: any, label: string | Message, icon: Icon.Name?, count: (number | () -> number)?, disabled: boolean? }
export type Props = {
	value: State<any>,
	items: { Item },
	multiple: boolean?,
	-- What assistive technology calls the list.
	label: Label?,
	-- Enter or a double click on an item.
	on_open: ((value: any) -> ())?,
	on_change: ((value: any) -> ())?,
	h: number?,
	w: number?,
	w_full: boolean?,
}

-- Typing: how long between letters they still make one name (as the
-- context menu's, AppKit's).
local TYPEAHEAD = 750

-- (A component: each row keeps its own hover.)
return ui.component(function(props: Props): Node
	local value = props.value
	local items = props.items
	local multiple = props.multiple == true
	local refs: { any } = {}
	-- The row that last had the keys, and the one a Shift click runs from.
	local focused = 0
	local anchor = 0

	local function chosen(o: Item): boolean
		local v = value:get()
		if multiple then
			return type(v) == "table" and table.find(v, o.value) ~= nil
		end
		return v == o.value
	end
	local function changed()
		if props.on_change then
			props.on_change(value:peek())
		end
	end
	local function choose(o: Item)
		if o.disabled or value:peek() == o.value then
			return
		end
		value:set(o.value)
		changed()
	end
	-- With `multiple`: the item in or out; with Shift, every item from the
	-- anchor to it in.
	local function toggle(i: number, run: boolean)
		local o = items[i]
		if o.disabled then
			return
		end
		local now = value:peek()
		local list = if type(now) == "table" then table.clone(now) else {}
		if run and anchor > 0 then
			local from, to = math.min(anchor, i), math.max(anchor, i)
			for k = from, to do
				local other = items[k]
				if not other.disabled and table.find(list, other.value) == nil then
					table.insert(list, other.value)
				end
			end
		else
			local at = table.find(list, o.value)
			if at then
				table.remove(list, at)
			else
				table.insert(list, o.value)
			end
			anchor = i
		end
		value:set(list)
		changed()
	end
	local function open(o: Item)
		if not o.disabled and props.on_open then
			props.on_open(o.value)
		end
	end
	local function focus(i: number)
		local el = refs[i] and refs[i]:get()
		if el then
			el:focus()
		end
	end

	-- Typing: what has been typed toward a name, and when last. One letter
	-- again and again steps through the names it starts.
	local typed = ""
	local typed_at = 0
	local function seek(ch: string)
		local now = ui.now()
		if now - typed_at > TYPEAHEAD then
			typed = ""
		end
		typed_at = now
		typed ..= string.lower(ch)
		local same = string.rep(string.sub(typed, 1, 1), #typed) == typed
		local want = if same then string.sub(typed, 1, 1) else typed
		local n = #items
		local start = if same or focused == 0 then focused else focused - 1
		for k = 1, n do
			local i = (start + k - 1) % n + 1
			local o = items[i]
			local name = string.lower(control.text(o.label) or "")
			if not o.disabled and string.sub(name, 1, #want) == want then
				focus(i)
				return
			end
		end
	end

	local rows: { Node } = {}
	for i, o in items do
		local ref = ui.ref()
		table.insert(refs, ref)
		local hovered = ui.use_state(false)
		local function on(): boolean
			return chosen(o)
		end
		local count: Node? = nil
		if o.count ~= nil then
			local c = o.count
			count = ui.text {
				function()
					return tostring(if type(c) == "function" then c() else c)
				end,
				tabular = true,
				shrink = 0,
				text_size = "$font.size.xs",
				color = "$text.tertiary",
			}
		end
		table.insert(
			rows,
			ui.row {
				ref = ref,
				role = "option",
				selected = on,
				label = o.label,
				focusable = not o.disabled,
				disabled = o.disabled,
				cursor = if o.disabled then nil else "pointer",
				relative = true,
				w_full = true,
				h = "$zeron.list.row",
				px = "$space.3",
				gap = "$space.2",
				items = "center",
				shrink = 0,
				rounded = "$radius.md",
				bg = function()
					if on() then
						return if hovered:get() then "$zeron.list.selected_hover" else "$zeron.list.selected"
					end
					return if hovered:get() and not o.disabled then "$hover" else "#00000000"
				end,
				color = function()
					if o.disabled then
						return "$text.disabled"
					end
					return if on() then "$text.primary" else "$text.secondary"
				end,
				focus = control.ring,
				on_hover = function(inside: boolean)
					hovered:set(inside)
				end,
				on_focus = function()
					focused = i
					if not multiple then
						choose(o)
					end
				end,
				on_click = function(e)
					if multiple then
						toggle(i, e.shift == true)
					else
						choose(o)
					end
				end,
				on_double_click = function()
					open(o)
				end,
				on_key = function(e: KeyEvent): boolean
					if e.key == "Enter" then
						open(o)
						return true
					end
					return false
				end,
				-- The bar at its start, there while it is chosen.
				ui.div {
					absolute = true,
					left = 0,
					top = 8,
					bottom = 8,
					w = 2,
					rounded = "$radius.full",
					bg = "$zeron.list.mark",
					opacity = function()
						return if on() then 1 else 0
					end,
					pointer_events = "none",
				},
				if o.icon then ui.div { shrink = 0, y = -0.5, Icon { name = o.icon, size = 16 } } else nil,
				ui.text {
					o.label,
					grow = 1,
					lines = 1,
					text_size = "$font.size.md",
					weight = "$font.weight.medium",
				},
				count,
				if multiple
					then ui.div {
						shrink = 0,
						color = "$zeron.list.mark",
						opacity = function()
							return if on() then 1 else 0
						end,
						Icon { name = "check", size = 14 },
					}
					else nil,
			}
		)
	end

	local list = ui.column {
		role = "listbox",
		label = props.label,
		w = props.w,
		w_full = if props.w then nil else true,
		gap = "$zeron.list.gap",
		on_key = function(e: KeyEvent): boolean
			if #e.key == 1 and e.key ~= " " and not e.cmd and not e.ctrl and not e.alt and not e.meta then
				seek(e.key)
				return true
			end
			return false
		end,
		table.unpack(rows),
	}
	if not props.h then
		return list
	end
	-- Taller than its room: it scrolls, its rows in from the edges by a
	-- focus ring's reach so the ring isn't clipped.
	return ui.scroll {
		h = props.h,
		w = props.w,
		w_full = props.w_full,
		fade = { 8, 8 },
		fade_overflow = true,
		ui.column { w_full = true, p = "$space.1", list },
	}
end)
