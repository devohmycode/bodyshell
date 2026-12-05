-- The list box (ds/list): one item chosen, the choice following the keys;
-- several chosen, each with its check; a long one that scrolls. Typing an
-- item's first letters goes to it; Enter or a double click opens it.

local ds = require("@ds")
local List = require("@ds/list")
local kit = require("@pages/kit")

local mailbox = ui.state("ls_mailbox", "inbox" :: any)
local opened = ui.state("ls_opened", "" :: any)
local languages = ui.state("ls_languages", { "en", "fr" } :: { any })
local branch = ui.state("ls_branch", "main" :: any)

local boxes: { List.Item } = {
	{ value = "inbox", label = ui.t("gallery.pages.list.inbox"), icon = "inbox", count = 4 },
	{ value = "drafts", label = ui.t("gallery.pages.list.drafts"), icon = "pen", count = 2 },
	{ value = "sent", label = ui.t("gallery.pages.list.sent"), icon = "arrow-up-right" },
	{ value = "archive", label = ui.t("gallery.pages.list.archive"), icon = "archive-minimalistic" },
	{ value = "trash", label = ui.t("gallery.pages.list.trash"), icon = "trash-bin-minimalistic", disabled = true },
}

local langs: { List.Item } = {
	{ value = "en", label = ui.t("gallery.pages.list.lang.en") },
	{ value = "fr", label = ui.t("gallery.pages.list.lang.fr") },
	{ value = "de", label = ui.t("gallery.pages.list.lang.de") },
	{ value = "es", label = ui.t("gallery.pages.list.lang.es") },
	{ value = "it", label = ui.t("gallery.pages.list.lang.it") },
	{ value = "ja", label = ui.t("gallery.pages.list.lang.ja"), disabled = true },
}

-- Branch names are data, the same in every language.
local branches: { List.Item } = {}
for _, name in {
	"main",
	"develop",
	"release/0.3",
	"release/0.4",
	"feature/list",
	"feature/table",
	"feature/separator",
	"feature/collapsible",
	"feature/tooltips",
	"fix/focus-ring",
	"fix/scroll-fade",
	"fix/typeahead",
	"docs/readme",
	"docs/tokens",
	"chore/deps",
	"chore/ci",
} do
	table.insert(branches, { value = name, label = name, icon = "git-branch" })
end

-- What the last item opened was, in the locale's words.
local function opened_line(): string
	local v = opened:get()
	for _, b in boxes do
		if b.value == v then
			return ui.t("gallery.pages.list.opened", { name = (b.label :: any):get() }):get()
		end
	end
	return ui.t("gallery.pages.list.open_hint"):get()
end

return {
	id = "list",
	title = ui.t("gallery.pages.list.title"),
	about = ui.t("gallery.pages.list.about"),
	demo = function()
		return kit.page(
			-- @bodyshell-example list
			kit.block(
				ui.t("gallery.pages.list.one"),
				List {
					value = mailbox,
					items = boxes,
					label = ui.t("gallery.pages.list.mailboxes"),
					w = 280,
					on_open = function(v: any)
						opened:set(v)
					end,
				},
				ds.Text { opened_line, style = "caption", tone = "tertiary" }
			),
			kit.block(
				ui.t("gallery.pages.list.several"),
				List { value = languages, items = langs, multiple = true, label = ui.t("gallery.pages.list.languages"), w = 280 },
				ds.Text {
					function()
						return ui.t("gallery.pages.list.chosen", { n = #(languages:get() :: { any }) }):get()
					end,
					style = "caption",
					tone = "tertiary",
				}
			),
			-- @bodyshell-example-end
			kit.block(
				ui.t("gallery.pages.list.long"),
				List { value = branch, items = branches, label = ui.t("gallery.pages.list.branches"), w = 280, h = 200 }
			)
		)
	end,
}
