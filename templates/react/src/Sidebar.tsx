// The sidebar: the app's name, its pages, and at its foot the settings and
// the mode (light, dark, the system's). `data-app-sidebar` is what a window's
// material tints (index.css).
import { Link } from "@tanstack/react-router";
import {
  // @bodyshell:if files
  FolderIcon,
  // @bodyshell:end
  HouseIcon,
  // @bodyshell:if gallery
  LayoutGridIcon,
  // @bodyshell:end
  type LucideIcon,
  MoonIcon,
  PanelLeftCloseIcon,
  SettingsIcon,
  SunIcon,
  SunMoonIcon,
} from "lucide-react";
import { useSyncExternalStore } from "react";

import { Button } from "./components/ui/button.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./components/ui/dropdown-menu.tsx";
import { hasTitleBarOverlay } from "./desktop.ts";
import { useI18n } from "./i18n/index.ts";
import { type Mode, modes, preferences, setPreference } from "./preferences.ts";

/** The app's name, in the sidebar and in the page's top row. */
export const APP_NAME = "Bodyshell React";

/**
 * The pages the sidebar lists, each named by its message in `pages` (i18n/en.ts).
 * Add a page here, in router.ts and in the messages.
 */
const PAGES = [
  { to: "/", page: "home", icon: HouseIcon },
  // @bodyshell:if files
  { to: "/files", page: "files", icon: FolderIcon },
  // @bodyshell:end
  // @bodyshell:if gallery
  { to: "/components", page: "components", icon: LayoutGridIcon },
  // @bodyshell:end
  // New pages above (create-bodyshell new page).
] as const;

const MODE_ICONS: Readonly<Record<Mode, LucideIcon>> = {
  system: SunMoonIcon,
  light: SunIcon,
  dark: MoonIcon,
};

const ENTRY =
  "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * The entry of the page open: its tint, and a mark on its edge, so that it
 * does not rest on a tint alone.
 */
const ACTIVE_ENTRY = {
  className:
    "relative bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-1.5 before:start-0 before:w-0.5 before:rounded-full before:bg-primary",
};

/** A page's icon at the sidebar's foot: a square a pointer and a thumb can hit. */
const FOOTER_ENTRY =
  "relative grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/** The page open, at the foot: its tint and a mark under it, not its colour alone. */
const ACTIVE_ICON = {
  className:
    "bg-sidebar-accent text-sidebar-accent-foreground after:absolute after:inset-x-2 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-primary",
};

/** The mode, from the sidebar's foot: the same preference as the settings' own. */
function ModeMenu() {
  const { t } = useI18n();
  const mode = useSyncExternalStore(preferences.subscribe, () => preferences.get().mode);
  const Icon = MODE_ICONS[mode];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={FOOTER_ENTRY}
        aria-label={t.sidebar.modeIs(t.modes[mode])}
        title={t.sidebar.mode}
      >
        <Icon className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t.sidebar.mode}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={mode}
            onValueChange={(value) => setPreference("mode", value as Mode)}
          >
            {modes.map((each) => (
              <DropdownMenuRadioItem key={each} value={each}>
                {t.modes[each]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Sidebar({
  onNavigate,
  onCollapse,
  collapseLabel,
}: {
  /** A page was chosen: on a small screen, the sidebar closes. */
  readonly onNavigate?: () => void;
  readonly onCollapse?: () => void;
  readonly collapseLabel: string;
}) {
  const { t } = useI18n();
  return (
    <aside
      data-app-sidebar
      className="flex h-full w-[var(--sidebar-width,16rem)] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
    >
      <div
        className={
          hasTitleBarOverlay()
            ? "app-drag flex h-10 shrink-0 items-center gap-1 px-3"
            : "flex items-center gap-1 px-3 py-2.5"
        }
      >
        <Link to="/" onClick={onNavigate} className="mr-auto text-sm font-semibold tracking-tight">
          {APP_NAME}
        </Link>
        {onCollapse === undefined ? null : (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={collapseLabel}
            title={collapseLabel}
            onClick={onCollapse}
          >
            <PanelLeftCloseIcon />
          </Button>
        )}
      </div>
      <nav aria-label={t.sidebar.pages} className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
          {PAGES.map(({ to, page, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                onClick={onNavigate}
                className={ENTRY}
                activeProps={ACTIVE_ENTRY}
                activeOptions={{ exact: true }}
              >
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{t.pages[page]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {/* One row of icons, each named for a screen reader and by its title; no
          rule above it, which a window's material would show as a seam. */}
      <div className="flex items-center gap-1 p-2">
        <Link
          to="/settings"
          onClick={onNavigate}
          className={FOOTER_ENTRY}
          activeProps={ACTIVE_ICON}
          aria-label={t.pages.settings}
          title={t.pages.settings}
        >
          <SettingsIcon className="size-4" aria-hidden />
        </Link>
        <ModeMenu />
      </div>
    </aside>
  );
}
