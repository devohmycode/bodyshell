// The window: the title bar on top, then the sidebar beside the page, which
// Ctrl+B (⌘B on a Mac) hides and shows and whose edge widens or narrows it; on
// small screens the sidebar opens over the page. Taken from the React
// template's layout.
import { A, type RouteSectionProps } from "@solidjs/router";
import { cn } from "cn";
import { createSignal, onCleanup, onMount, Show } from "solid-js";

import { bindCommands, defaults, followSystem, readInteractions } from "./interactions.ts";
import { t } from "./i18n/index.ts";
import { preferences, setPreference } from "./preferences.ts";
import { Sidebar } from "./Sidebar.tsx";
import {
  clampSidebarWidth,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MIN_WIDTH,
  SIDEBAR_WIDTH_STEP,
} from "./sidebarWidth.ts";
import { TitleBar } from "./TitleBar.tsx";
import { VisualEffects } from "./VisualEffects.tsx";

/** Tailwind's `md`: from there, the sidebar sits beside the page. */
const WIDE = "(min-width: 48rem)";

const apple = /Mac OS X|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? "");
/** How the sidebar's shortcut shows. */
const SIDEBAR_SHORTCUT = apple ? "⌘B" : "Ctrl+B";

/** The window: what bounds the sidebar's width. */
const room = () => globalThis.innerWidth;

/**
 * The sidebar's edge, from `md`: it sets the sidebar's width by the pointer
 * or the arrow keys, kept in this browser's preferences. While it is
 * dragged the width is the sidebar's alone, without its animation, and kept
 * once let go.
 */
function SidebarEdge(props: { readonly width: number }) {
  const [dragging, setDragging] = createSignal(false);
  const setWidth = (next: number) => setPreference("sidebarWidth", clampSidebarWidth(next, room()));
  const most = () => clampSidebarWidth(Number.POSITIVE_INFINITY, room());

  const onPointerDown = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    setDragging(true);
    const startX = event.clientX;
    const start = props.width;
    const sidebar = handle.parentElement;
    let next = start;
    sidebar?.setAttribute("data-resizing", "");
    const move = (moved: PointerEvent) => {
      next = clampSidebarWidth(start + (moved.clientX - startX), room());
      sidebar?.style.setProperty("--sidebar-width", `${next}px`);
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      sidebar?.removeAttribute("data-resizing");
      setDragging(false);
      setWidth(next);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  };
  const onKey = (event: KeyboardEvent) => {
    const step =
      event.key === "ArrowRight"
        ? SIDEBAR_WIDTH_STEP
        : event.key === "ArrowLeft"
          ? -SIDEBAR_WIDTH_STEP
          : undefined;
    if (step !== undefined) setWidth(props.width + step);
    else if (event.key === "Home") setWidth(SIDEBAR_MIN_WIDTH);
    else if (event.key === "End") setWidth(Number.POSITIVE_INFINITY);
    else if (event.key === "Enter") setWidth(SIDEBAR_DEFAULT_WIDTH);
    else return;
    event.preventDefault();
  };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t().sidebar.width}
      aria-valuemin={SIDEBAR_MIN_WIDTH}
      aria-valuemax={most()}
      aria-valuenow={props.width}
      tabIndex={0}
      title={t().sidebar.widthHint}
      onPointerDown={onPointerDown}
      onKeyDown={onKey}
      onDblClick={() => setWidth(SIDEBAR_DEFAULT_WIDTH)}
      class={cn(
        "absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize touch-none outline-none",
        "after:absolute after:inset-y-0 after:left-[3px] after:w-0.5 hover:after:bg-primary focus-visible:after:bg-primary",
        dragging() && "after:bg-primary",
      )}
    />
  );
}

export function Layout(props: RouteSectionProps) {
  let palette!: HTMLDialogElement;
  function runCommand(key: string, value?: string) {
    if (key === "mode") setPreference("mode", value === "dark" ? "dark" : "light");
    else
      setPreference(
        "interactions",
        key === "reset"
          ? defaults
          : readInteractions({ ...preferences().interactions, [key]: value }),
      );
  }
  const [open, setOpen] = createSignal(false);
  const collapsed = () => preferences().sidebarCollapsed;
  const width = () => preferences().sidebarWidth;

  /** Hides or shows the sidebar beside the page; on small screens, opens or closes it over the page. */
  const toggle = () => {
    if (globalThis.matchMedia?.(WIDE).matches === false) setOpen((shown) => !shown);
    else setPreference("sidebarCollapsed", !collapsed());
  };

  onMount(() => {
    const stop = followSystem(() => preferences().interactions);
    const unbind = bindCommands(palette);
    onCleanup(() => {
      stop();
      unbind();
    });
    const onKey = (event: KeyboardEvent) => {
      if (palette.open || event.defaultPrevented) return;
      if (event.key === "Escape" && open()) {
        setOpen(false);
        return;
      }
      if (event.key.toLowerCase() !== "b" || event.altKey || event.shiftKey) return;
      if (apple ? !event.metaKey : !event.ctrlKey) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    onCleanup(() => window.removeEventListener("keydown", onKey));
  });

  return (
    <>
      <dialog data-commands ref={palette} aria-label={t().interactions.commands}>
        <strong>{t().interactions.commands}</strong>
        <input type="search" aria-label={t().interactions.search} />
        <span role="status">{t().interactions.empty}</span>
        <button
          type="button"
          id="command-darkMode"
          data-action
          onClick={() => runCommand("mode", "dark")}
        >
          {t().interactions.darkMode}
        </button>
        <button
          type="button"
          id="command-lightMode"
          data-action
          onClick={() => runCommand("mode", "light")}
        >
          {t().interactions.lightMode}
        </button>
        <button
          type="button"
          id="command-compactMode"
          data-action
          onClick={() => runCommand("density", "compact")}
        >
          {t().interactions.compactMode}
        </button>
        <button
          type="button"
          id="command-reduceMode"
          data-action
          onClick={() => runCommand("motion", "reduced")}
        >
          {t().interactions.reduceMode}
        </button>
        <button
          type="button"
          id="command-opaqueMode"
          data-action
          onClick={() => runCommand("surface", "opaque")}
        >
          {t().interactions.opaqueMode}
        </button>
        <button
          type="button"
          id="command-reset"
          data-action
          data-local
          onClick={() => runCommand("reset")}
        >
          {t().interactions.reset}
        </button>
        <button type="button">{t().interactions.close}</button>
      </dialog>
      <VisualEffects />
      <div class="flex h-dvh flex-col overflow-hidden">
        <TitleBar
          collapsed={collapsed()}
          shortcut={SIDEBAR_SHORTCUT}
          onToggleSidebar={toggle}
          onOpenSidebar={() => setOpen(true)}
        />
        <div class="flex min-h-0 flex-1">
          <div
            style={{ "--sidebar-width": `${width()}px` }}
            class="relative z-20 hidden shrink-0 md:flex"
          >
            <div
              inert={collapsed()}
              class={cn(
                "flex overflow-hidden transition-[width] duration-200 ease-out motion-reduce:transition-none in-data-resizing:transition-none",
                collapsed() ? "w-0" : "w-(--sidebar-width)",
              )}
            >
              <Sidebar />
            </div>
            <Show when={!collapsed()}>
              <SidebarEdge width={width()} />
            </Show>
          </div>
          <Show when={open()}>
            <div class="fixed inset-0 z-40 flex md:hidden">
              <button
                type="button"
                class="absolute inset-0 bg-black/40"
                aria-label={t().sidebar.close}
                onClick={() => setOpen(false)}
              />
              <div class="relative flex w-64">
                <Sidebar onNavigate={() => setOpen(false)} onClose={() => setOpen(false)} />
              </div>
            </div>
          </Show>
          <main class="flex min-w-0 flex-1 flex-col">
            <div class="min-h-0 flex-1">{props.children}</div>
          </main>
        </div>
      </div>
    </>
  );
}

export function NotFound() {
  return (
    <div class="grid h-full place-content-center gap-2 p-6 text-center text-sm">
      <p>{t().notFound.text}</p>
      <A href="/" class="underline underline-offset-3">
        {t().notFound.back}
      </A>
    </div>
  );
}
