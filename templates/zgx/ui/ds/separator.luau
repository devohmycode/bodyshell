-- A separator: a hairline between groups, across or down. `strong` for the
-- one rule that divides a whole page; a `label` puts a word in a gap in it
-- ("or"). Down, it is 16 points tall (a bar's groups) or `length` long, and
-- `length = "full"` stretches it down its whole row. It is decoration,
-- hidden from assistive technology, as zgx's own `ui.separator` is; this
-- one leaves the room round it to its container, as the rest of the design
-- system does. `ds.Divider` is the same component, under its first name.
--
--   Separator {}                                    across
--   Separator { label = ui.t("…") }                 with a word in it
--   Separator { vertical = true }                   between a bar's groups
--   Separator { vertical = true, length = "full" }  down a whole row

-- (Its word may be a message, `ui.t`, drawn as it is.)
export type Props = {
	vertical: boolean?,
	label: (string | Message)?,
	strong: boolean?,
	-- Down: its length in points, or "full" for its row's height.
	length: (number | "full")?,
}

return function(props: Props?): Node
	local p: Props = props or {}
	local ink = if p.strong then "$border" else "$border.subtle"
	if p.vertical then
		if p.length == "full" then
			return ui.div { w = 1, shrink = 0, self = "stretch", bg = ink, aria_hidden = true }
		end
		return ui.div { w = 1, h = (p.length :: number?) or 16, shrink = 0, self = "center", bg = ink, aria_hidden = true }
	end
	if p.label then
		return ui.row {
			w_full = true,
			gap = "$space.3",
			items = "center",
			ui.div { h = 1, grow = 1, bg = ink, aria_hidden = true },
			ui.text { p.label, shrink = 0, text_size = "$font.size.xs", weight = "$font.weight.medium", color = "$text.tertiary" },
			ui.div { h = 1, grow = 1, bg = ink, aria_hidden = true },
		}
	end
	return ui.div { h = 1, w_full = true, shrink = 0, bg = ink, aria_hidden = true }
end
