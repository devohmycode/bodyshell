-- The design system, on zgx's primitives. Three layers, as zgx's design
-- guide has them: the theme (tokens.luau, themes/*.json) holds every value;
-- the components here turn tokens into styles with `ui.variants`; the design
-- lint (`ui.theme.strict`, on in app.luau) keeps screens from going around
-- them.
--
-- Screens take what they need from here:
--   local ds = require("@ds")
--   ds.Text { "Welcome", style = "display" }
--
-- From Zeron's design system (https://github.com/zeronsh/zeron,
-- apps/zgx/ui/ds, MIT): its general-purpose components, without the ones
-- made for Zeron's own screens (the composer, the transcript, the sidebar of
-- sessions, onboarding, the code editor, git).

-- (First: the words' catalog, before any module makes a message.)
local locale = require("@self/locale")
local tokens = require("@self/tokens")
local surface = require("@self/surface")
local status = require("@self/status")

export type SurfaceKind = surface.Kind
export type StatusKind = status.Kind

-- The modules that export several pieces.
local badge = require("@self/badge")
local people = require("@self/people")
local banner = require("@self/banner")
local dialog = require("@self/dialog")
local progress = require("@self/progress")
local layout = require("@self/layout")
local toolbar = require("@self/toolbar")
local skeleton = require("@self/skeleton")

return {
	-- Loads the themes and declares the app's tokens: an entry calls it
	-- first, before it builds anything.
	setup = tokens.setup,
	-- Dates and times in the locale's words (ds/locale).
	Locale = locale,
	Text = require("@self/text"),
	Button = require("@self/button"),
	Surface = surface,
	Icon = require("@self/icon"),
	Switch = require("@self/switch"),
	Segmented = require("@self/segmented"),
	Dropdown = require("@self/dropdown"),
	-- What shows as the pointer rests on something: every node tooltip's
	-- frame (`HoverCard.Card`, `HoverCard.Tip`).
	HoverCard = require("@self/hover_card"),
	RollText = require("@self/roll_text"),
	SidebarIcon = require("@self/sidebar_icon"),
	FadeText = require("@self/fade_text"),
	-- An email address that can be hidden, blurred.
	PrivateText = require("@self/private_text"),
	Tooltip = require("@self/tooltip"),
	Avatar = require("@self/avatar"),
	Tile = require("@self/tile"),
	TitleBar = require("@self/title_bar"),
	-- Controls and pieces every surface shares.
	IconButton = require("@self/icon_button").IconButton,
	ToggleButton = require("@self/toggle_button"),
	Menu = require("@self/menu"),
	ContextMenu = require("@self/context_menu"),
	Glass = require("@self/glass").Panel,
	glass = require("@self/glass").style,
	SectionTitle = require("@self/section_title"),
	Hint = require("@self/hint"),
	-- Fields, choices, notices, overlays, and the pieces a settings page is
	-- built from.
	Kbd = require("@self/kbd"),
	TextField = require("@self/text_field"),
	TextArea = require("@self/text_area"),
	SearchField = require("@self/search_field"),
	Checkbox = require("@self/checkbox"),
	RadioGroup = require("@self/radio"),
	Select = require("@self/select"),
	Slider = require("@self/slider"),
	NumberStepper = require("@self/stepper"),
	Tabs = require("@self/tabs"),
	-- A list box, a table on zgx's data grid, a header that shows or hides
	-- what is under it, and a line between groups.
	List = require("@self/list"),
	Table = require("@self/table"),
	Collapsible = require("@self/collapsible"),
	Separator = require("@self/separator"),
	Badge = badge.Badge,
	Tag = badge.Tag,
	Count = badge.Count,
	Dot = badge.Dot,
	AvatarStack = people.AvatarStack,
	Person = people.Person,
	Timestamp = people.Timestamp,
	Callout = banner.Callout,
	Banner = banner.Banner,
	toast = require("@self/toast"),
	Dialog = dialog.Dialog,
	Sheet = dialog.Sheet,
	EmptyState = require("@self/empty_state"),
	Skeleton = skeleton.Bar,
	SkeletonRow = skeleton.Row,
	ProgressBar = progress.ProgressBar,
	ProgressRing = progress.ProgressRing,
	Divider = layout.Divider,
	Link = layout.Link,
	Breadcrumbs = layout.Breadcrumbs,
	KeyValue = layout.KeyValue,
	SplitButton = require("@self/split_button"),
	Toolbar = toolbar.Toolbar,
	ToolbarGroup = toolbar.Group,
	ToolbarSpacer = toolbar.Spacer,
	Settings = require("@self/settings"),
	-- The app's scrollbar, floating over a scroll view's trailing edge.
	Rail = require("@self/rail"),
	-- The scheme, the window's material and the accent, as one picker, and
	-- its accents alone (`AppearancePicker.Accents`).
	AppearancePicker = require("@self/appearance_picker"),
	-- The accent, the text size and the fonts the app is drawn in.
	look = require("@self/look"),
	Status = status.Status,
	StatusDot = status.StatusDot,
	StatusIcon = status.StatusIcon,
	StatusTag = status.StatusTag,
	island = require("@self/island"),
	-- Frosted or opaque, for the whole app.
	material = require("@self/material"),
	-- How things move, and Reduce motion.
	motion = require("@self/motion"),
}
