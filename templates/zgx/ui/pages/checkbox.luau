-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/checkbox.luau, MIT).
-- Checkbox and radio group, and a staging list whose folder box is
-- tri-state.

local Checkbox = require("@ds/checkbox")
local RadioGroup = require("@ds/radio")
local kit = require("@pages/kit")

local a = ui.state("cb_a", true)
local b = ui.state("cb_b", false)
local c = ui.state("cb_c", true)
local strategy = ui.state("rg_strategy", "squash")
local density = ui.state("rg_density", "regular")
-- A folder's files, each staged or not. (File names are data, the same in
-- every language.)
local staged = ui.state("cb_staged", { true, false, true })
local FILES = { "ds/badge.luau", "ds/checkbox.luau", "ds/tokens.luau" }

local function all(): boolean
	for _, on in staged:get() do
		if not on then
			return false
		end
	end
	return true
end
local function some(): boolean
	local any, every = false, true
	for _, on in staged:get() do
		any = any or on
		every = every and on
	end
	return any and not every
end

return {
	id = "checkbox",
	title = ui.t("gallery.pages.checkbox.title"),
	about = ui.t("gallery.pages.checkbox.about"),
	demo = function()
		local files: { Node } = {}
		for i, name in FILES do
			table.insert(
				files,
				ui.div {
					pl = "$space.5",
					Checkbox {
						value = function()
							return staged:get()[i]
						end,
						on_change = function(on)
							staged:set_key(i, on)
						end,
						label = name,
					},
				}
			)
		end
		return kit.page(
			-- @bodyshell-example checkbox
			kit.block(
				ui.t("gallery.pages.checkbox.states.block"),
				kit.row(
					Checkbox { value = a, label = ui.t("gallery.pages.checkbox.states.checked") },
					Checkbox { value = b, label = ui.t("gallery.pages.checkbox.states.unchecked") },
					Checkbox {
						value = function()
							return false
						end,
						mixed = function()
							return true
						end,
						label = ui.t("gallery.pages.checkbox.states.mixed"),
					},
					Checkbox { value = c, label = ui.t("gallery.pages.checkbox.states.disabled"), disabled = true },
					Checkbox { value = b, name = ui.t("gallery.pages.checkbox.states.alone") }
				)
			),
			kit.block(
				ui.t("gallery.pages.checkbox.described.block"),
				ui.column {
					w = 360,
					gap = "$space.3",
					Checkbox { value = a, label = ui.t("gallery.pages.checkbox.described.sign"), description = ui.t("gallery.pages.checkbox.described.sign_line") },
					Checkbox { value = b, label = ui.t("gallery.pages.checkbox.described.push"), description = ui.t("gallery.pages.checkbox.described.push_line") },
				}
			),
			kit.block(
				ui.t("gallery.pages.checkbox.folder.block"),
				ui.column {
					gap = "$space.2",
					Checkbox {
						value = all,
						mixed = some,
						on_change = function(on)
							staged:set { on, on, on }
						end,
						label = "ds/",
					},
					table.unpack(files),
				}
			),
			-- @bodyshell-example-end
			-- @bodyshell-example radio-group
			kit.block(
				ui.t("gallery.pages.checkbox.radio.block"),
				ui.row {
					gap = "$space.7",
					items = "start",
					flex_wrap = true,
					ui.column {
						w = 300,
						RadioGroup {
							value = strategy,
							label = ui.t("gallery.pages.checkbox.radio.strategy"),
							options = {
								{ value = "merge", label = ui.t("gallery.pages.checkbox.radio.merge"), description = ui.t("gallery.pages.checkbox.radio.merge_line") },
								{ value = "squash", label = ui.t("gallery.pages.checkbox.radio.squash"), description = ui.t("gallery.pages.checkbox.radio.squash_line") },
								{ value = "rebase", label = ui.t("gallery.pages.checkbox.radio.rebase"), description = ui.t("gallery.pages.checkbox.radio.rebase_line") },
								{ value = "ff", label = ui.t("gallery.pages.checkbox.radio.ff"), description = ui.t("gallery.pages.checkbox.radio.ff_line"), disabled = true },
							},
						},
					},
					RadioGroup {
						value = density,
						label = ui.t("gallery.pages.checkbox.radio.density"),
						direction = "row",
						options = {
							{ value = "compact", label = ui.t("gallery.pages.checkbox.radio.compact") },
							{ value = "regular", label = ui.t("gallery.pages.checkbox.radio.regular") },
							{ value = "roomy", label = ui.t("gallery.pages.checkbox.radio.roomy") },
						},
					},
				}
			)
			-- @bodyshell-example-end
		)
	end,
}
