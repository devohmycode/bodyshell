// The sidebar: the app's pages, and at its foot the settings, the About page
// and the mode (light, dark, the system's). `data-app-sidebar` marks it for
// the stylesheet.
import { A } from "@solidjs/router";
import MoonIcon from "lucide-solid/icons/moon";
import PanelLeftCloseIcon from "lucide-solid/icons/panel-left-close";
import SunIcon from "lucide-solid/icons/sun";
import SunMoonIcon from "lucide-solid/icons/sun-moon";
import { For, Show } from "solid-js";
import { Dynamic } from "solid-js/web";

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
import { t } from "./i18n/index.ts";
import { FOOTER_PAGES, PAGES } from "./navigation.ts";
import { type Mode, modes, preferences, setPreference } from "./preferences.ts";

const MODE_ICONS: Readonly<Record<Mode, typeof SunIcon>> = {
  system: SunMoonIcon,
  light: SunIcon,
  dark: MoonIcon,
};

const ENTRY =
  "relative flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * The entry of the page open: its tint, and a mark on its edge, so that it
 * does not rest on a tint alone.
 */
const ACTIVE_ENTRY =
  "bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-1.5 before:start-0 before:w-0.5 before:rounded-full before:bg-primary";

/** A page's icon at the sidebar's foot: a square a pointer and a thumb can hit. */
const FOOTER_ENTRY =
  "relative grid size-9 place-items-center rounded-md hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/** The page open, at the foot: its tint and a mark under it, not its colour alone. */
const ACTIVE_ICON =
  "bg-sidebar-accent text-sidebar-accent-foreground after:absolute after:inset-x-2 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-primary";

/** The mode, from the sidebar's foot: the same preference as the settings' own. */
function ModeMenu() {
  const mode = () => preferences().mode;
  return (
    <DropdownMenu placement="top-start">
      <DropdownMenuTrigger
        class={`${FOOTER_ENTRY} text-muted-foreground`}
        aria-label={t().sidebar.modeIs(t().modes[mode()])}
        title={t().sidebar.mode}
      >
        <Dynamic component={MODE_ICONS[mode()]} class="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent class="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t().sidebar.mode}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={mode()}
            onChange={(value: string) => setPreference("mode", value as Mode)}
          >
            <For each={modes}>
              {(each) => (
                <DropdownMenuRadioItem value={each}>{t().modes[each]}</DropdownMenuRadioItem>
              )}
            </For>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Sidebar(props: {
  /** A page was chosen: on a small screen, the sidebar closes. */
  readonly onNavigate?: () => void;
  /** On a small screen, the sidebar over the page has its own close button. */
  readonly onClose?: () => void;
}) {
  const navigate = () => props.onNavigate?.();
  return (
    <aside
      data-app-sidebar
      class="flex h-full w-[var(--sidebar-width,16rem)] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
    >
      <Show when={props.onClose}>
        {(close) => (
          <div class="flex justify-end px-2 pt-2">
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={t().sidebar.close}
              title={t().sidebar.close}
              onClick={() => close()()}
            >
              <PanelLeftCloseIcon aria-hidden="true" />
            </Button>
          </div>
        )}
      </Show>
      <nav aria-label={t().sidebar.pages} class="min-h-0 flex-1 overflow-y-auto p-2">
        <ul class="grid grid-cols-[minmax(0,1fr)] gap-0.5">
          <For each={PAGES}>
            {(entry) => (
              <li>
                <A
                  href={entry.href}
                  end
                  onClick={navigate}
                  class={ENTRY}
                  activeClass={ACTIVE_ENTRY}
                  inactiveClass="text-sidebar-foreground"
                >
                  <Dynamic
                    component={entry.icon}
                    class="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span class="min-w-0 flex-1 truncate">{t().pages[entry.page]}</span>
                </A>
              </li>
            )}
          </For>
        </ul>
      </nav>
      {/* One row of icons, each named for a screen reader and by its title. */}
      <div class="flex items-center gap-1 p-2">
        <For each={FOOTER_PAGES}>
          {(entry) => (
            <A
              href={entry.href}
              onClick={navigate}
              class={FOOTER_ENTRY}
              activeClass={ACTIVE_ICON}
              inactiveClass="text-muted-foreground"
              aria-label={t().pages[entry.page]}
              title={t().pages[entry.page]}
            >
              <Dynamic component={entry.icon} class="size-4" aria-hidden="true" />
            </A>
          )}
        </For>
        <ModeMenu />
      </div>
    </aside>
  );
}

