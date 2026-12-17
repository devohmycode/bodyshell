// The sidebar beside the page, which Ctrl+B hides and shows and its edge
// widens or narrows; on small screens it opens over the page. In the desktop
// app without a title bar, the page's top row drags the window. Taken from
// Decurion's layout.
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { cn } from "cn";
import { MenuIcon, PanelLeftOpenIcon } from "lucide-react";
import {
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { Button } from "./components/ui/button.tsx";
import { isEditable, sameShortcut, shortcutText } from "./components/ui/lib/commands.ts";
import { type HandleKey, ResizeHandle } from "./components/ui/resizable.tsx";
// @bodyshell:if controls
import { ToastHost } from "./components/ui/toast.tsx";
// @bodyshell:end
import { hasTitleBarOverlay } from "./desktop.ts";
import { useI18n } from "./i18n/index.ts";
import { revealPage } from "./motion.ts";
import { preferences, setPreference } from "./preferences.ts";
import { shortcuts } from "./shortcuts.ts";
import { APP_NAME, Sidebar } from "./Sidebar.tsx";
import { clampSidebarWidth, SIDEBAR_DEFAULT_WIDTH, SIDEBAR_MIN_WIDTH, SIDEBAR_WIDTH_STEP } from "./sidebarWidth.ts";
import { VisualEffects } from "./VisualEffects.tsx";

/** Tailwind's `md`: from there, the sidebar sits beside the page. */
const WIDE = "(min-width: 48rem)";

const SIDEBAR_KEYS = ["Mod", "B"];
const SIDEBAR_SHORTCUT = shortcutText(SIDEBAR_KEYS);

/** Hides or shows the sidebar beside the page; on small screens, opens or closes it over the page. */
function toggleSidebar(setOpen: Dispatch<SetStateAction<boolean>>) {
  if (globalThis.matchMedia?.(WIDE).matches === false) setOpen((shown) => !shown);
  else setPreference("sidebarCollapsed", !preferences.get().sidebarCollapsed);
}

/** The window: what bounds the sidebar's width. */
const room = () => globalThis.innerWidth;

/**
 * The sidebar's edge, from `md`: it sets the sidebar's width by the pointer
 * or the arrow keys, kept in this browser's preferences. While it is
 * dragged the width is the sidebar's alone, without its animation, and kept
 * once let go.
 */
function SidebarEdge({ width }: { readonly width: number }) {
  const { t } = useI18n();
  const edge = useRef<HTMLDivElement>(null);
  const setWidth = (next: number) => setPreference("sidebarWidth", clampSidebarWidth(next, room()));
  const most = clampSidebarWidth(Number.POSITIVE_INFINITY, room());
  const sidebar = () => edge.current?.parentElement ?? null;
  const steps: Record<HandleKey, number> = {
    back: width - SIDEBAR_WIDTH_STEP,
    forward: width + SIDEBAR_WIDTH_STEP,
    least: SIDEBAR_MIN_WIDTH,
    most: Number.POSITIVE_INFINITY,
    toggle: SIDEBAR_DEFAULT_WIDTH,
  };
  return (
    <ResizeHandle
      ref={edge}
      orientation="vertical"
      label={t.sidebar.width}
      title={t.sidebar.widthHint}
      value={width}
      min={SIDEBAR_MIN_WIDTH}
      max={most}
      onMoveStart={() => sidebar()?.setAttribute("data-resizing", "")}
      onMove={(delta) =>
        sidebar()?.style.setProperty("--sidebar-width", `${clampSidebarWidth(width + delta, room())}px`)
      }
      onMoveEnd={(delta) => {
        sidebar()?.removeAttribute("data-resizing");
        setWidth(width + delta);
      }}
      onKey={(key) => setWidth(steps[key])}
      className={cn(
        "absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize [-webkit-app-region:no-drag] [app-region:no-drag]",
        "after:absolute after:inset-y-0 after:left-[3px] after:w-0.5 hover:after:bg-primary focus-visible:after:bg-primary data-dragging:after:bg-primary",
      )}
    />
  );
}

export function Layout() {
  const content = useRef<HTMLDivElement>(null);
  const path = useRouterState({ select: (state) => state.resolvedLocation?.pathname });
  const previous = useRef(path);
  useLayoutEffect(() => {
    if (path && previous.current && previous.current !== path) revealPage(content.current);
    previous.current = path;
  }, [path]);
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(preferences.subscribe, () => preferences.get().sidebarCollapsed);
  const width = useSyncExternalStore(preferences.subscribe, () => preferences.get().sidebarWidth);
  const overlay = hasTitleBarOverlay();

  const toggle = () => toggleSidebar(setOpen);
  useEffect(() => {
    const remove = shortcuts.add({
      layer: "app",
      active: () => !isEditable(document.activeElement),
      claims: (keys) => sameShortcut(keys, SIDEBAR_KEYS, shortcuts.platform),
      run: () => {
        toggleSidebar(setOpen);
        return true;
      },
    });
    const stop = shortcuts.listen();
    return () => {
      stop();
      remove();
    };
  }, []);

  const menu = (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        className="md:hidden"
        aria-label={t.sidebar.open}
        onClick={() => setOpen(true)}
      >
        <MenuIcon />
      </Button>
      {collapsed ? (
        <Button
          variant="ghost"
          size="icon-sm"
          className="hidden md:inline-flex"
          aria-label={t.sidebar.show(SIDEBAR_SHORTCUT)}
          title={t.sidebar.show(SIDEBAR_SHORTCUT)}
          onClick={toggle}
        >
          <PanelLeftOpenIcon />
        </Button>
      ) : null}
      <Link to="/" className={cn("text-sm font-semibold", !collapsed && "md:hidden")}>
        {APP_NAME}
      </Link>
    </>
  );
  return (
    <>
      <VisualEffects />
      <div className="flex h-dvh overflow-hidden">
        <div
          style={{ "--sidebar-width": `${width}px` } as CSSProperties}
          className="relative z-20 hidden shrink-0 md:flex"
        >
          <div
            inert={collapsed}
            className={cn(
              "flex overflow-hidden transition-[width] duration-200 ease-out motion-reduce:transition-none in-data-resizing:transition-none",
              collapsed ? "w-0" : "w-(--sidebar-width)",
            )}
          >
            <Sidebar onCollapse={toggle} collapseLabel={t.sidebar.hide(SIDEBAR_SHORTCUT)} />
          </div>
          {collapsed ? null : <SidebarEdge width={width} />}
        </div>
        {open ? (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-black/40"
              aria-label={t.sidebar.close}
              onClick={() => setOpen(false)}
            />
            <div className="relative flex">
              <Sidebar
                onNavigate={() => setOpen(false)}
                onCollapse={() => setOpen(false)}
                collapseLabel={t.sidebar.close}
              />
            </div>
          </div>
        ) : null}
        <main className="flex min-w-0 flex-1 flex-col">
          {overlay ? (
            <div data-app-header className="app-drag window-controls-inset flex h-10 shrink-0 items-center gap-2 px-2">
              {menu}
            </div>
          ) : (
            <div
              data-app-header
              className={cn("flex items-center gap-2 border-b px-2 py-1.5", !collapsed && "md:hidden")}
            >
              {menu}
            </div>
          )}
          <div ref={content} data-page-content="" tabIndex={-1} className="min-h-0 flex-1">
            <Outlet />
          </div>
        </main>
      </div>
      {/* @bodyshell:if controls */}
      {/* Once per app: notify("Saved", "success") shows a notice from anywhere. */}
      <ToastHost labels={t.ui.toast} />
      {/* @bodyshell:end */}
    </>
  );
}

export function NotFound() {
  const { t } = useI18n();
  return (
    <div className="grid h-full place-content-center gap-2 p-6 text-center text-sm">
      <p>{t.notFound.text}</p>
      <Link to="/" className="underline underline-offset-3">
        {t.notFound.back}
      </Link>
    </div>
  );
}
