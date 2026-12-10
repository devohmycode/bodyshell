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

-- The base and the components, which a project can also take one by one
-- (ds/components; it loads the words' catalog first, before any module
-- makes a message).
local components = require("@self/components")
local surface = require("@self/surface")
local status = require("@self/status")

export type SurfaceKind = surface.Kind
export type StatusKind = status.Kind

-- The modules that export several pieces.
local people = require("@self/people")
local layout = require("@self/layout")
local toolbar = require("@self/toolbar")
local skeleton = require("@self/skeleton")

return {
	-- Loads the themes and declares the app's tokens: an entry calls it
	-- first, before it builds anything.
	setup = components.setup,
	-- Dates and times in the locale's words (ds/locale).
	Locale = components.Locale,
	Text = components.Text,
	Button = components.Button,
	Surface = components.Surface,
	Icon = components.Icon,
	Switch = components.Switch,
	Segmented = require("@self/segmented"),
	Dropdown = require("@self/dropdown"),
	-- What shows as the pointer rests on something: every node tooltip's
	-- frame (`HoverCard.Card`, `HoverCard.Tip`).
	HoverCard = components.HoverCard,
	RollText = components.RollText,
	SidebarIcon = require("@self/sidebar_icon"),
	FadeText = components.FadeText,
	-- An email address that can be hidden, blurred.
	PrivateText = require("@self/private_text"),
	Tooltip = components.Tooltip,
	Avatar = require("@self/avatar"),
	Tile = require("@self/tile"),
	TitleBar = require("@self/title_bar"),
	-- Controls and pieces every surface shares.
	IconButton = components.IconButton,
	ToggleButton = require("@self/toggle_button"),
	Menu = components.Menu,
	ContextMenu = require("@self/context_menu"),
	Glass = components.Glass,
	glass = components.glass,
	SectionTitle = require("@self/section_title"),
	Hint = components.Hint,
	-- Fields, choices, notices, overlays, and the pieces a settings page is
	-- built from.
	Kbd = components.Kbd,
	TextField = components.TextField,
	TextArea = components.TextArea,
	SearchField = require("@self/search_field"),
	Checkbox = components.Checkbox,
	RadioGroup = components.RadioGroup,
	Select = components.Select,
	Slider = components.Slider,
	NumberStepper = require("@self/stepper"),
	Tabs = components.Tabs,
	-- A list box, a table on zgx's data grid, a header that shows or hides
	-- what is under it, and a line between groups.
	List = components.List,
	Table = components.Table,
	Collapsible = components.Collapsible,
	Separator = components.Separator,
	Badge = components.Badge,
	Tag = components.Tag,
	Count = components.Count,
	Dot = components.Dot,
	AvatarStack = people.AvatarStack,
	Person = people.Person,
	Timestamp = people.Timestamp,
	Callout = components.Callout,
	Banner = components.Banner,
	toast = components.toast,
	Dialog = components.Dialog,
	ConfirmDialog = components.ConfirmDialog,
	Sheet = components.Sheet,
	EmptyState = components.EmptyState,
	Skeleton = skeleton.Bar,
	SkeletonRow = skeleton.Row,
	ProgressBar = components.ProgressBar,
	ProgressRing = components.ProgressRing,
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
	look = components.look,
	Status = components.Status,
	StatusDot = components.StatusDot,
	StatusIcon = components.StatusIcon,
	StatusTag = components.StatusTag,
	island = require("@self/island"),
	-- Frosted or opaque, for the whole app.
	material = components.material,
	-- How things move, and Reduce motion.
	motion = components.motion,
}
