-- A table: records in rows under a header of columns, on zgx's data grid
-- (`ui.data_grid`, WAI-ARIA's grid) in the theme's colours, framed as the
-- design system's sunken wells are. The header stays in sight while the
-- rows scroll (and the rows are virtual: a hundred thousand build only what
-- shows). A header's click, or Enter on it, sorts by its column (up, down,
-- then as given); a click selects a row, Shift and ⌘ (Ctrl) take more, and
-- the arrows move the current cell and its row. One Tab stop; Home, End and
-- the Page keys move too, Enter or a double click activates a row
-- (`on_activate`) and ⌘C (Ctrl+C) copies the rows selected.
--
-- `Table { label = "People", columns = { { id = "name", title = "Name", sortable = true }, … }, rows = state }`.
-- A column's title may be a message (`ui.t`): the header follows the
-- locale, keeping the widths and order the person gave the columns.

local control = require("@self/control")

-- (`title` a string or a message; the rest as zgx's GridColumn.)
export type Column = {
	id: string,
	title: (string | Message)?,
	width: number?,
	min_width: number?,
	sortable: boolean?,
	align: ("start" | "end")?,
}
export type Props = {
	label: Label?,
	columns: { Column },
	rows: State<{ any }>,
	sort: State<GridSort?>?,
	selection: State<{ number }>?,
	-- A cell's text, from its value (numbers, dates, words in the locale).
	cell: ((value: any, column: string, record: any) -> string)?,
	on_activate: ((row: number) -> ())?,
	h: number?,
	w: number?,
	w_full: boolean?,
}

-- (A component: its columns are a state of its own.)
return ui.component(function(props: Props): Node
	-- The columns as the grid takes them, their titles in words now (read
	-- in an effect, a message's follow the locale).
	local function titled(): { GridColumn }
		local out: { GridColumn } = {}
		for _, c in props.columns do
			table.insert(out, {
				id = c.id,
				title = control.text(c.title) or "",
				width = c.width,
				min_width = c.min_width,
				sortable = c.sortable,
				align = c.align,
			})
		end
		return out
	end
	local columns = ui.use_state(titled())
	-- The titles in the locale's words as it changes, each column keeping
	-- its width and its place.
	ui.effect(function()
		local now = titled()
		local by: { [string]: GridColumn } = {}
		for _, c in now do
			by[c.id] = c
		end
		local kept: { GridColumn } = {}
		for _, c in columns:peek() do
			local fresh = by[c.id]
			if fresh then
				fresh.width = c.width
				table.insert(kept, fresh)
			end
		end
		columns:set(if #kept == #now then kept else now)
	end)
	return ui.column {
		h = props.h or 280,
		w = props.w,
		w_full = if props.w then nil else (props.w_full ~= false),
		rounded = "$radius.lg",
		border = 1,
		border_color = "$zeron.well.edge",
		bg = "$surface.raised",
		overflow = "hidden",
		ui.data_grid {
			label = props.label,
			columns = columns,
			rows = props.rows,
			sort = props.sort,
			selection = props.selection,
			cell = props.cell,
			on_activate = props.on_activate,
			grow = 1,
			w_full = true,
			-- (Every other row on the grid's sunken fill: Zeron's is a deep
			-- well's, so the rows take the hover wash instead. Selected rows
			-- take the list box's accent wash: Zeron's selected chip is white
			-- in the light theme, unseen on its rows.)
			theme = { surface = { sunken = "{hover}" }, selection = { item = "{zeron.list.selected}" } },
		},
	}
end)
