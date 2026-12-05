// The sidebar: the app's pages, and at its foot the settings, the About page
// and the mode (light, dark, the system's). `data-app-sidebar` marks it for
// the stylesheet.
import { booleanAttribute, Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { type IconNode, Moon, PanelLeftClose, Sun, SunMoon } from "lucide";

import { Button } from "./components/ui/button";
import {
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./components/ui/dropdown-menu";
import { Icon } from "./components/ui/icon";
import { t } from "./i18n/index";
import { FOOTER_PAGES, injectPath, PAGES } from "./navigation";
import { type Mode, modes, preferences, setPreference } from "./preferences";

const MODE_ICONS: Readonly<Record<Mode, IconNode>> = {
  system: SunMoon,
  light: Sun,
  dark: Moon,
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

@Component({
  selector: "aside[appSidebar]",
  imports: [
    Button,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
    Icon,
    RouterLink,
  ],
  host: {
    "data-app-sidebar": "",
    class:
      "flex h-full w-[var(--sidebar-width,16rem)] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
  },
  template: `
    @if (closable()) {
      <div class="flex justify-end px-2 pt-2">
        <button
          appButton
          size="icon-sm"
          variant="ghost"
          [attr.aria-label]="t().sidebar.close"
          [title]="t().sidebar.close"
          (click)="closed.emit()"
        >
          <svg [appIcon]="closeIcon"></svg>
        </button>
      </div>
    }
    <nav [attr.aria-label]="t().sidebar.pages" class="min-h-0 flex-1 overflow-y-auto p-2">
      <ul class="grid grid-cols-[minmax(0,1fr)] gap-0.5">
        @for (entry of pages; track entry.href) {
          <li>
            <a
              [routerLink]="entry.href"
              [class]="path() === entry.href ? activeEntry : entryLook"
              [attr.aria-current]="path() === entry.href ? 'page' : null"
              (click)="navigate.emit()"
            >
              <svg [appIcon]="entry.icon" class="size-4 shrink-0 text-muted-foreground"></svg>
              <span class="min-w-0 flex-1 truncate">{{ t().pages[entry.page] }}</span>
            </a>
          </li>
        }
      </ul>
    </nav>
    <!-- One row of icons, each named for a screen reader and by its title. -->
    <div class="flex items-center gap-1 p-2">
      @for (entry of footerPages; track entry.href) {
        <a
          [routerLink]="entry.href"
          [class]="path() === entry.href ? activeIcon : iconLook"
          [attr.aria-current]="path() === entry.href ? 'page' : null"
          [attr.aria-label]="t().pages[entry.page]"
          [title]="t().pages[entry.page]"
          (click)="navigate.emit()"
        >
          <svg [appIcon]="entry.icon" class="size-4"></svg>
        </a>
      }
      <!-- The mode, from the sidebar's foot: the same preference as the settings' own. -->
      <button
        type="button"
        [class]="iconLook"
        [appDropdownMenuTrigger]="modeMenu"
        placement="top-start"
        [attr.aria-label]="t().sidebar.modeIs(t().modes[mode()])"
        [title]="t().sidebar.mode"
      >
        <svg [appIcon]="modeIcon()" class="size-4"></svg>
      </button>
      <ng-template #modeMenu>
        <div appDropdownMenuContent class="min-w-44">
          <div appDropdownMenuGroup>
            <span appDropdownMenuLabel>{{ t().sidebar.mode }}</span>
            <div appDropdownMenuRadioGroup [value]="mode()" (valueChange)="setMode($event)">
              @for (each of modes; track each) {
                <button appDropdownMenuRadioItem [value]="each">{{ t().modes[each] }}</button>
              }
            </div>
          </div>
        </div>
      </ng-template>
    </div>
  `,
})
export class Sidebar {
  /** On a small screen, the sidebar over the page has its own close button. */
  readonly closable = input(false, { transform: booleanAttribute });
  /** A page was chosen: on a small screen, the sidebar closes. */
  readonly navigate = output<void>();
  /** The close button was pressed. */
  readonly closed = output<void>();

  protected readonly t = t;
  protected readonly pages = PAGES;
  protected readonly footerPages = FOOTER_PAGES;
  protected readonly modes = modes;
  protected readonly closeIcon = PanelLeftClose;
  protected readonly path = injectPath();

  protected readonly entryLook = `${ENTRY} text-sidebar-foreground`;
  protected readonly activeEntry = `${ENTRY} ${ACTIVE_ENTRY}`;
  protected readonly iconLook = `${FOOTER_ENTRY} text-muted-foreground`;
  protected readonly activeIcon = `${FOOTER_ENTRY} ${ACTIVE_ICON}`;

  protected readonly mode = computed(() => preferences().mode);
  protected readonly modeIcon = computed(() => MODE_ICONS[this.mode()]);

  protected setMode(value: string | undefined): void {
    const mode = modes.find((each) => each === value);
    if (mode !== undefined) setPreference("mode", mode);
  }
}
