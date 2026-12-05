// The title bar: the button that shows or hides the sidebar, the app's mark
// and name, the page on screen and, in the desktop shell, the window's
// buttons. `data-tauri-drag-region` lets the bar move the frameless Tauri
// window; it does nothing in a browser.
import { A, useLocation } from "@solidjs/router";
import MenuIcon from "lucide-solid/icons/menu";
// @bodyshell:if desktop
import MinusIcon from "lucide-solid/icons/minus";
// @bodyshell:end
import PanelLeftCloseIcon from "lucide-solid/icons/panel-left-close";
import PanelLeftOpenIcon from "lucide-solid/icons/panel-left-open";
// @bodyshell:if desktop
import SquareIcon from "lucide-solid/icons/square";
import XIcon from "lucide-solid/icons/x";
// @bodyshell:end
import { Show } from "solid-js";

import { APP_MARK, APP_NAME } from "./app.ts";
import { Button } from "./components/ui/button.tsx";
import { t } from "./i18n/index.ts";
import { pageAt } from "./navigation.ts";
// @bodyshell:if desktop
import { closeWindow, isTauri, minimizeWindow, toggleMaximizeWindow } from "./platform/window.ts";
// @bodyshell:end

// @bodyshell:if desktop
const WINDOW_BUTTON =
  "grid w-11 place-items-center text-muted-foreground outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 focus-visible:text-foreground [&_svg]:pointer-events-none";

/** Minimize, maximize and close, at the bar's right end: the window has no frame of its own. */
function WindowButtons() {
  return (
    <div class="flex self-stretch">
      <button
        type="button"
        class={WINDOW_BUTTON}
        aria-label={t().window.minimize}
        title={t().window.minimize}
        onClick={() => void minimizeWindow()}
      >
        <MinusIcon class="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        class={WINDOW_BUTTON}
        aria-label={t().window.maximize}
        title={t().window.maximize}
        onClick={() => void toggleMaximizeWindow()}
      >
        <SquareIcon class="size-3" aria-hidden="true" />
      </button>
      <button
        type="button"
        class={`${WINDOW_BUTTON} hover:bg-destructive hover:text-white focus-visible:bg-destructive focus-visible:text-white`}
        aria-label={t().window.close}
        title={t().window.close}
        onClick={() => void closeWindow()}
      >
        <XIcon class="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
// @bodyshell:end

export function TitleBar(props: {
  /** The sidebar is hidden beside the page (from the `md` width). */
  readonly collapsed: boolean;
  /** How the sidebar's shortcut shows: "Ctrl+B" or "⌘B". */
  readonly shortcut: string;
  readonly onToggleSidebar: () => void;
  /** On a small screen: opens the sidebar over the page. */
  readonly onOpenSidebar: () => void;
}) {
  const location = useLocation();
  const pageName = () => {
    const page = pageAt(location.pathname);
    return page === undefined ? undefined : t().pages[page];
  };
  const toggleLabel = () =>
    props.collapsed ? t().sidebar.show(props.shortcut) : t().sidebar.hide(props.shortcut);
  return (
    <header
      data-tauri-drag-region
      class="flex h-10 shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar ps-2 text-sidebar-foreground select-none"
    >
      <Button
        variant="ghost"
        size="icon-sm"
        class="md:hidden"
        aria-label={t().sidebar.open}
        title={t().sidebar.open}
        onClick={() => props.onOpenSidebar()}
      >
        <MenuIcon aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        class="hidden md:inline-flex"
        aria-label={toggleLabel()}
        aria-expanded={!props.collapsed}
        title={toggleLabel()}
        onClick={() => props.onToggleSidebar()}
      >
        <Show when={props.collapsed} fallback={<PanelLeftCloseIcon aria-hidden="true" />}>
          <PanelLeftOpenIcon aria-hidden="true" />
        </Show>
      </Button>
      <A
        href="/"
        end
        class="flex items-center gap-2 rounded-md text-sm font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          aria-hidden="true"
          class="grid size-6 place-items-center rounded-md bg-primary text-xs font-semibold text-primary-foreground"
        >
          {APP_MARK}
        </span>
        {APP_NAME}
      </A>
      <span
        data-tauri-drag-region
        class="min-w-0 flex-1 self-stretch truncate text-sm leading-10 text-muted-foreground"
      >
        {pageName()}
      </span>
      {/* @bodyshell:if desktop */}
      <Show when={isTauri}>
        <WindowButtons />
      </Show>
      {/* @bodyshell:end */}
    </header>
  );
}
