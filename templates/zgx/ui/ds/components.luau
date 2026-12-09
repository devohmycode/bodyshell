-- The design system's base and its components, one block each: what a
-- project gets, piece by piece, when it takes them one by one (the base
-- first: the theme, the words, the motion and the glass every component
-- reads). The app's own design system (ds/init.luau) adds Zeron's other
-- pieces to these.
--
--   local ds = require("@ds/components")
--   ds.setup()
--   ds.Button { "Save", on_click = save }

-- (First: the words' catalog, before any module makes a message.)
local locale = require("@self/locale")
local tokens = require("@self/tokens")

return {
	-- Loads the themes and declares the app's tokens: an entry calls it
	-- first, before it builds anything.
	setup = tokens.setup,
	-- Dates and times in the locale's words.
	Locale = locale,
	Text = require("@self/text"),
	Icon = require("@self/icon"),
	Hint = require("@self/hint"),
	Kbd = require("@self/kbd"),
	FadeText = require("@self/fade_text"),
	RollText = require("@self/roll_text"),
	Glass = require("@self/glass").Panel,
	glass = require("@self/glass").style,
	Status = require("@self/status").Status,
	StatusDot = require("@self/status").StatusDot,
	StatusIcon = require("@self/status").StatusIcon,
	StatusTag = require("@self/status").StatusTag,
	-- The accent, the text size and the fonts the app is drawn in.
	look = require("@self/look"),
	-- Frosted or opaque, for the whole app.
	material = require("@self/material"),
	-- How things move, and Reduce motion.
	motion = require("@self/motion"),
	-- @bodyshell:if component:alert
	Callout = require("@self/banner").Callout,
	Banner = require("@self/banner").Banner,
	-- @bodyshell:end
	-- @bodyshell:if component:badge
	Badge = require("@self/badge").Badge,
	Tag = require("@self/badge").Tag,
	Count = require("@self/badge").Count,
	Dot = require("@self/badge").Dot,
	-- @bodyshell:end
	-- @bodyshell:if component:button
	Button = require("@self/button"),
	-- @bodyshell:end
	-- @bodyshell:if component:card
	Surface = require("@self/surface"),
	-- @bodyshell:end
	-- @bodyshell:if component:checkbox
	Checkbox = require("@self/checkbox"),
	-- @bodyshell:end
	-- @bodyshell:if component:collapsible
	Collapsible = require("@self/collapsible"),
	-- @bodyshell:end
	-- @bodyshell:if component:confirm-dialog
	ConfirmDialog = require("@self/confirm_dialog"),
	-- @bodyshell:end
	-- @bodyshell:if component:dialog
	Dialog = require("@self/dialog").Dialog,
	Sheet = require("@self/dialog").Sheet,
	-- @bodyshell:end
	-- @bodyshell:if component:dropdown-menu
	Menu = require("@self/menu"),
	-- @bodyshell:end
	-- @bodyshell:if component:empty-state
	EmptyState = require("@self/empty_state"),
	-- @bodyshell:end
	-- @bodyshell:if component:list
	List = require("@self/list"),
	-- @bodyshell:end
	-- @bodyshell:if component:progress-bar
	ProgressBar = require("@self/progress").ProgressBar,
	-- @bodyshell:end
	-- @bodyshell:if component:radio-group
	RadioGroup = require("@self/radio"),
	-- @bodyshell:end
	-- @bodyshell:if component:select
	Select = require("@self/select"),
	-- @bodyshell:end
	-- @bodyshell:if component:separator
	Separator = require("@self/separator"),
	-- @bodyshell:end
	-- @bodyshell:if component:slider
	Slider = require("@self/slider"),
	-- @bodyshell:end
	-- @bodyshell:if component:spinner
	ProgressRing = require("@self/spinner"),
	-- @bodyshell:end
	-- @bodyshell:if component:switch
	Switch = require("@self/switch"),
	-- @bodyshell:end
	-- @bodyshell:if component:table
	Table = require("@self/table"),
	-- @bodyshell:end
	-- @bodyshell:if component:tabs
	Tabs = require("@self/tabs"),
	-- @bodyshell:end
	-- @bodyshell:if component:text-field
	TextField = require("@self/text_field"),
	-- @bodyshell:end
	-- @bodyshell:if component:textarea
	TextArea = require("@self/text_area"),
	-- @bodyshell:end
	-- @bodyshell:if component:toast
	toast = require("@self/toast"),
	-- @bodyshell:end
	-- @bodyshell:if component:tooltip
	Tooltip = require("@self/tooltip"),
	-- What shows as the pointer rests on something: every node tooltip's
	-- frame (`HoverCard.Card`, `HoverCard.Tip`).
	HoverCard = require("@self/hover_card"),
	-- An icon alone, its label its tooltip.
	IconButton = require("@self/icon_button").IconButton,
	-- @bodyshell:end
}
