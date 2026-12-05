-- Adapted from Zeron's design system workbench (apps/zgx/ui/demos/text_field.luau, MIT).
-- Text field: every piece and state.

local ds = require("@ds")
local kit = require("@pages/kit")

-- (What is typed is data: an address, a password, a token and a branch stay
-- as they are in every language. The disabled field's words are read once,
-- in the locale of the moment, as what it holds.)
local name = ui.state("tf_name", "")
local email = ui.state("tf_email", "ada@")
local password = ui.state("tf_password", "correct horse")
local token = ui.state("tf_token", "atl_live_4f9a")
local url = ui.state("tf_url", "")
local small = ui.state("tf_small", "")
local large = ui.state("tf_large", "")
local readonly = ui.state("tf_disabled", ui.t("gallery.pages.text_field.parts.read_only"):get())
local branch = ui.state("tf_branch", "feature/components")

return {
	id = "text_field",
	title = ui.t("gallery.pages.text_field.title"),
	about = ui.t("gallery.pages.text_field.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example text-field
			kit.block(
				ui.t("gallery.pages.text_field.labelled.block"),
				ui.row {
					gap = "$space.6",
					items = "start",
					flex_wrap = true,
					kit.form(
						ds.TextField {
							value = name,
							label = ui.t("gallery.pages.text_field.labelled.name"),
							placeholder = "Ada Lovelace",
							hint = ui.t("gallery.pages.text_field.labelled.name_hint"),
						},
						ds.TextField {
							value = email,
							label = ui.t("gallery.pages.text_field.labelled.email"),
							placeholder = "you@example.com",
							icon = "global",
							inputmode = "email",
							error = function()
								local v = email:get()
								return if v ~= "" and not string.find(v, "@.+%.") then ui.t("gallery.pages.text_field.labelled.email_error"):get() else nil
							end,
						}
					),
					kit.form(
						ds.TextField {
							value = password,
							label = ui.t("gallery.pages.text_field.labelled.password"),
							password = true,
							hint = ui.t("gallery.pages.text_field.labelled.password_hint"),
						},
						ds.TextField {
							value = branch,
							label = ui.t("gallery.pages.text_field.labelled.branch"),
							icon = "git-branch",
							clearable = true,
							count = {
								of = function()
									return #branch:get()
								end,
								soft = 40,
								max = 60,
							},
						}
					),
				}
			),
			-- @bodyshell-example-end
			kit.block(
				ui.t("gallery.pages.text_field.sizes.block"),
				kit.row(
					ds.TextField { value = small, size = "sm", placeholder = ui.t("gallery.pages.text_field.sizes.small"), w = 180 },
					ds.TextField { value = url, placeholder = ui.t("gallery.pages.text_field.sizes.medium"), w = 200 },
					ds.TextField { value = large, size = "lg", placeholder = ui.t("gallery.pages.text_field.sizes.large"), w = 220 }
				)
			),
			kit.block(
				ui.t("gallery.pages.text_field.parts.block"),
				kit.row(
					ds.TextField { value = token, icon = "lock-keyhole-unlocked", clearable = true, w = 240, name = ui.t("gallery.pages.text_field.parts.token") },
					ds.TextField {
						value = url,
						placeholder = ui.t("gallery.pages.text_field.parts.go_to"),
						icon = "map-arrow-right",
						trailing = ds.Kbd { keys = "cmd+k" },
						w = 220,
					},
					ds.TextField { value = readonly, disabled = true, w = 200, name = ui.t("gallery.pages.text_field.parts.disabled") }
				)
			)
		)
	end,
}
