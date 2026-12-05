-- A collapsible: a header that shows or hides what is under it. The header
-- is a button that a click, Enter or Space opens and closes, its chevron
-- turning a quarter as it opens; it tells assistive technology whether it
-- is open (`expanded`) and is named by its title. Under the title, a line
-- may say more. What it holds is built as it opens, set in under the title.
--
-- zgx has a disclosure of its own (`ui.disclosure`), but its chevron is a
-- glyph that assistive technology reads as part of the header's name; this
-- one hides its chevron, as every glyph of the design system is hidden.
--
-- `Collapsible { open = state, title = "Advanced", description = "…", …content }`.

local motion = require("@self/motion")
local Icon = require("@self/icon")
local control = require("@self/control")

-- (Its words may be messages, `ui.t`, drawn as they are.)
export type Props = {
	[number]: Child,
	open: State<boolean>,
	title: string | Message,
	description: (string | Message)?,
	w: number?,
	w_full: boolean?,
}

-- The chevron's box: with the header's inset and gap, where the content
-- starts (`space.2` + 16 + `space.2` = `space.6`).
local GLYPH = 16

return function(props: Props): Node
	local open = props.open
	local content: { Child } = {}
	for _, child in ipairs(props) do
		table.insert(content, child)
	end
	local header = ui.row {
		role = "button",
		label = props.title,
		description = control.text(props.description),
		expanded = function(): boolean
			return open:get()
		end,
		focusable = true,
		cursor = "pointer",
		w_full = true,
		gap = "$space.2",
		px = "$space.2",
		py = "$zeron.space.tight",
		items = "center",
		rounded = "$radius.md",
		hover = { bg = "$hover" },
		active = { bg = "$pressed" },
		focus = control.ring,
		on_click = function()
			open:set(not open:peek())
		end,
		ui.div {
			w = GLYPH,
			h = GLYPH,
			shrink = 0,
			items = "center",
			justify = "center",
			aria_hidden = true,
			color = "$text.tertiary",
			rotate = motion.spring(open, { from = 0, to = 90, stiffness = 380, damping = 30 }),
			Icon { name = "alt-arrow-right", size = 14 },
		},
		ui.column {
			grow = 1,
			gap = "$zeron.space.hair",
			ui.text { props.title, text_size = "$font.size.md", weight = "$font.weight.medium", color = "$text.primary" },
			if props.description
				then ui.text { props.description, wrap = true, text_size = "$font.size.sm", color = "$text.secondary" }
				else nil,
		},
	}
	return ui.column {
		w = props.w,
		w_full = if props.w then nil else (props.w_full ~= false),
		gap = "$space.1",
		header,
		ui.show(function(): boolean
			return open:get()
		end, function(): Node
			return ui.column { pl = "$space.6", pr = "$space.2", pb = "$space.2", gap = "$space.2", table.unpack(content) }
		end),
	}
end
