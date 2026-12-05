-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/choices.luau, MIT).
-- Select, slider and number stepper.

local Select = require("@ds/select")
local Slider = require("@ds/slider")
local NumberStepper = require("@ds/stepper")
local kit = require("@pages/kit")

local appearance = ui.state("ch_appearance", "system")
local editor = ui.state("ch_editor", nil :: string?)
local merge = ui.state("ch_merge", "squash")
local zone = ui.state("ch_zone", "lon")
local long_one = ui.state("ch_long", "long")
local volume = ui.state("ch_volume", 60)
local scale = ui.state("ch_scale", 100)
local context = ui.state("ch_context", 200)
local agents = ui.state("ch_agents", 4)
local timeout = ui.state("ch_timeout", 30)
local opacity = ui.state("ch_opacity", 0.9)

return {
	id = "choices",
	title = ui.t("gallery.pages.choices.title"),
	about = ui.t("gallery.pages.choices.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example select
			kit.block(
				ui.t("gallery.pages.choices.blocks.select"),
				ui.row {
					gap = "$space.6",
					items = "start",
					flex_wrap = true,
					Select {
						value = appearance,
						label = ui.t("gallery.pages.choices.appearance.label"),
						options = {
							{ value = "system", label = ui.t("gallery.pages.choices.appearance.system"), icon = "monitor" },
							{ value = "light", label = ui.t("gallery.pages.choices.appearance.light"), icon = "global" },
							{ value = "dark", label = ui.t("gallery.pages.choices.appearance.dark"), icon = "moon" },
						},
					},
					Select {
						value = editor,
						label = ui.t("gallery.pages.choices.editor.label"),
						placeholder = ui.t("gallery.pages.choices.editor.placeholder"),
						hint = ui.t("gallery.pages.choices.editor.hint"),
						-- (Editor names are data, the same in every language.)
						options = {
							{ value = "zed", label = "Zed" },
							{ value = "cursor", label = "Cursor" },
							{ value = "code", label = "VS Code" },
							{ value = "xcode", label = "Xcode", disabled = true },
						},
					},
					Select {
						value = merge,
						label = ui.t("gallery.pages.choices.merge.label"),
						w = 280,
						options = {
							{ value = "merge", label = ui.t("gallery.pages.choices.merge.commit.label"), description = ui.t("gallery.pages.choices.merge.commit.description") },
							{ value = "squash", label = ui.t("gallery.pages.choices.merge.squash.label"), description = ui.t("gallery.pages.choices.merge.squash.description") },
							{ value = "rebase", label = ui.t("gallery.pages.choices.merge.rebase.label"), description = ui.t("gallery.pages.choices.merge.rebase.description") },
						},
					},
				},
				kit.row(
					Select {
						value = zone,
						name = ui.t("gallery.pages.choices.zone.name"),
						w = 200,
						options = {
							{ value = "hon", label = ui.t("gallery.pages.choices.zone.hon") }, { value = "anc", label = ui.t("gallery.pages.choices.zone.anc") },
							{ value = "van", label = ui.t("gallery.pages.choices.zone.van") }, { value = "den", label = ui.t("gallery.pages.choices.zone.den") },
							{ value = "chi", label = ui.t("gallery.pages.choices.zone.chi") }, { value = "nyc", label = ui.t("gallery.pages.choices.zone.nyc") },
							{ value = "sao", label = ui.t("gallery.pages.choices.zone.sao") }, { value = "lon", label = ui.t("gallery.pages.choices.zone.lon") },
							{ value = "par", label = ui.t("gallery.pages.choices.zone.par") }, { value = "cai", label = ui.t("gallery.pages.choices.zone.cai") },
							{ value = "dub", label = ui.t("gallery.pages.choices.zone.dub") }, { value = "del", label = ui.t("gallery.pages.choices.zone.del") },
							{ value = "sgp", label = ui.t("gallery.pages.choices.zone.sgp") }, { value = "tok", label = ui.t("gallery.pages.choices.zone.tok") },
							{ value = "syd", label = ui.t("gallery.pages.choices.zone.syd") }, { value = "akl", label = ui.t("gallery.pages.choices.zone.akl") },
						},
					},
					Select {
						value = long_one,
						name = ui.t("gallery.pages.choices.long.name"),
						w = 160,
						options = {
							{ value = "long", label = ui.t("gallery.pages.choices.long.long") },
							{ value = "short", label = ui.t("gallery.pages.choices.long.short") },
						},
					},
					Select { value = appearance, size = "lg", w = 200, name = ui.t("gallery.pages.choices.large"), options = { { value = "system", label = ui.t("gallery.pages.choices.appearance.system"), icon = "monitor" }, { value = "light", label = ui.t("gallery.pages.choices.appearance.light"), icon = "global" }, { value = "dark", label = ui.t("gallery.pages.choices.appearance.dark"), icon = "moon" } } }
				),
				kit.row(
					Select { value = appearance, size = "sm", w = 160, name = ui.t("gallery.pages.choices.small"), options = { { value = "system", label = ui.t("gallery.pages.choices.appearance.system") }, { value = "light", label = ui.t("gallery.pages.choices.appearance.light") }, { value = "dark", label = ui.t("gallery.pages.choices.appearance.dark") } } },
					Select { value = appearance, disabled = true, w = 180, name = ui.t("gallery.pages.choices.disabled"), options = { { value = "system", label = ui.t("gallery.pages.choices.appearance.system") } } },
					Select {
						value = editor,
						w = 200,
						name = ui.t("gallery.pages.choices.error.name"),
						placeholder = ui.t("gallery.pages.choices.error.placeholder"),
						options = { { value = "zed", label = "Zed" } },
						error = function()
							return if editor:get() == nil then ui.t("gallery.pages.choices.error.message"):get() else nil
						end,
					}
				)
			),
			-- @bodyshell-example-end
			-- @bodyshell-example slider
			kit.block(
				ui.t("gallery.pages.choices.blocks.slider"),
				ui.column {
					gap = "$space.5",
					w = 360,
					Slider {
						value = volume,
						min = 0,
						max = 100,
						step = 1,
						label = ui.t("gallery.pages.choices.volume"),
						w_full = true,
						format = function(v)
							-- (A percentage in the locale's way: "60%", "60 %".)
							return ui.t("gallery.pages.choices.percent", { n = math.floor(v) }):get()
						end,
					},
					Slider {
						value = scale,
						min = 75,
						max = 150,
						label = ui.t("gallery.pages.choices.scale"),
						w_full = true,
						marks = {
							{ value = 75, label = ui.t("gallery.pages.choices.percent", { n = 75 }) },
							{ value = 100, label = ui.t("gallery.pages.choices.percent", { n = 100 }) },
							{ value = 125, label = ui.t("gallery.pages.choices.percent", { n = 125 }) },
							{ value = 150, label = ui.t("gallery.pages.choices.percent", { n = 150 }) },
						},
					},
					Slider {
						value = opacity,
						min = 0.5,
						max = 1,
						step = 0.01,
						label = ui.t("gallery.pages.choices.opacity"),
						w_full = true,
						disabled = true,
						format = function(v)
							return ui.t("gallery.pages.choices.percent", { n = math.floor(v * 100 + 0.5) }):get()
						end,
					},
				}
			),
			-- @bodyshell-example-end
			kit.block(
				ui.t("gallery.pages.choices.blocks.stepper"),
				kit.row(
					-- (Units are symbols, the same in every language.)
					NumberStepper { value = agents, min = 1, max = 8, label = ui.t("gallery.pages.choices.tasks") },
					NumberStepper { value = timeout, min = 5, max = 300, step = 5, unit = "s", label = ui.t("gallery.pages.choices.timeout") },
					NumberStepper { value = context, min = 0, max = 1000, step = 50, unit = "k", size = "sm", name = ui.t("gallery.pages.choices.context") },
					NumberStepper { value = agents, disabled = true, name = ui.t("gallery.pages.choices.disabled"), label = ui.t("gallery.pages.choices.locked") }
				)
			)
		)
	end,
}
