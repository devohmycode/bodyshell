// The window: the title bar on top, then the sidebar beside the page, which
// Ctrl+B (⌘B on a Mac) hides and shows and whose edge widens or narrows it; on
// small screens the sidebar opens over the page. Over the page, the veil
// (visual-effects.ts), drawn only while the preference is on. Taken from the
// Solid template's layout.
import { Component, computed, Directive, ElementRef, inject, signal } from "@angular/core";
import { RouterLink, RouterOutlet } from "@angular/router";
import { cn } from "cn";

import { bindCommands, defaults, followSystem, readInteractions } from "./interactions";
import { DestroyRef, viewChild } from "@angular/core";
import { t } from "./i18n/index";
import { preferences, setPreference } from "./preferences";
import { Sidebar } from "./sidebar";
import {
  clampSidebarWidth,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MIN_WIDTH,
  SIDEBAR_WIDTH_STEP,
} from "./sidebar-width";
import { TitleBar } from "./title-bar";
import { visualEffectVars } from "./visual-effects";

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
@Directive({
  selector: "[appSidebarEdge]",
  host: {
    role: "separator",
    "aria-orientation": "vertical",
    tabindex: "0",
    "[attr.aria-label]": "t().sidebar.width",
    "[attr.aria-valuemin]": "min",
    "[attr.aria-valuemax]": "most()",
    "[attr.aria-valuenow]": "width()",
    "[title]": "t().sidebar.widthHint",
    "[class]": "classes()",
    "(pointerdown)": "drag($event)",
    "(keydown)": "onKey($event)",
    "(dblclick)": "setWidth(defaultWidth)",
  },
})
class SidebarEdge {
  protected readonly t = t;
  /** The width now, read where it is kept: a key held down counts every step. */
  protected readonly width = computed(() => preferences().sidebarWidth);
  protected readonly min = SIDEBAR_MIN_WIDTH;
  protected readonly defaultWidth = SIDEBAR_DEFAULT_WIDTH;
  private readonly handle = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly dragging = signal(false);

  protected readonly classes = computed(() =>
    cn(
      "absolute inset-y-0 -right-1 z-20 block w-2 cursor-col-resize touch-none outline-none",
      "after:absolute after:inset-y-0 after:left-[3px] after:w-0.5 hover:after:bg-primary focus-visible:after:bg-primary",
      this.dragging() && "after:bg-primary",
    ),
  );

  protected most(): number {
    return clampSidebarWidth(Number.POSITIVE_INFINITY, room());
  }

  protected setWidth(next: number): void {
    setPreference("sidebarWidth", clampSidebarWidth(next, room()));
  }

  protected drag(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = this.handle;
    handle.setPointerCapture(event.pointerId);
    this.dragging.set(true);
    const startX = event.clientX;
    const start = this.width();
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
      this.dragging.set(false);
      this.setWidth(next);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  }

  protected onKey(event: KeyboardEvent): void {
    const step =
      event.key === "ArrowRight"
        ? SIDEBAR_WIDTH_STEP
        : event.key === "ArrowLeft"
          ? -SIDEBAR_WIDTH_STEP
          : undefined;
    if (step !== undefined) this.setWidth(this.width() + step);
    else if (event.key === "Home") this.setWidth(SIDEBAR_MIN_WIDTH);
    else if (event.key === "End") this.setWidth(Number.POSITIVE_INFINITY);
    else if (event.key === "Enter") this.setWidth(SIDEBAR_DEFAULT_WIDTH);
    else return;
    event.preventDefault();
  }
}

@Component({
  selector: "app-root",
  imports: [RouterOutlet, Sidebar, SidebarEdge, TitleBar],
  host: { "(window:keydown)": "onKey($event)" },
  template: `
    <dialog data-commands #palette [attr.aria-label]="t().interactions.commands">
      <strong>{{ t().interactions.commands }}</strong>
      <input type="search" [attr.aria-label]="t().interactions.search" />
      <span role="status">{{ t().interactions.empty }}</span>
      <button type="button" id="command-darkMode" data-action (click)="runCommand('mode', 'dark')">{{ t().interactions.darkMode }}</button>
      <button type="button" id="command-lightMode" data-action (click)="runCommand('mode', 'light')">{{ t().interactions.lightMode }}</button>
      <button type="button" id="command-compactMode" data-action (click)="runCommand('density', 'compact')">{{ t().interactions.compactMode }}</button>
      <button type="button" id="command-reduceMode" data-action (click)="runCommand('motion', 'reduced')">{{ t().interactions.reduceMode }}</button>
      <button type="button" id="command-opaqueMode" data-action (click)="runCommand('surface', 'opaque')">{{ t().interactions.opaqueMode }}</button>
      <button type="button" id="command-reset" data-action data-local (click)="runCommand('reset')">{{ t().interactions.reset }}</button>
      <button type="button">{{ t().interactions.close }}</button>
    </dialog>
    @if (effects().enabled) {
      <div data-visual-wash aria-hidden="true" [style]="wash()"></div>
    }
    <div class="flex h-dvh flex-col overflow-hidden">
      <header
        appTitleBar
        [collapsed]="collapsed()"
        [shortcut]="shortcut"
        (toggleSidebar)="toggle()"
        (openSidebar)="open.set(true)"
      ></header>
      <div class="flex min-h-0 flex-1">
        <div [style.--sidebar-width]="width() + 'px'" class="relative z-20 hidden shrink-0 md:flex">
          <div [attr.inert]="collapsed() ? '' : null" [class]="beside()">
            <aside appSidebar></aside>
          </div>
          @if (!collapsed()) {
            <div appSidebarEdge></div>
          }
        </div>
        @if (open()) {
          <div class="fixed inset-0 z-40 flex md:hidden">
            <button
              type="button"
              class="absolute inset-0 bg-black/40"
              [attr.aria-label]="t().sidebar.close"
              (click)="open.set(false)"
            ></button>
            <div class="relative flex w-64">
              <aside appSidebar closable (navigate)="open.set(false)" (closed)="open.set(false)"></aside>
            </div>
          </div>
        }
        <main class="flex min-w-0 flex-1 flex-col">
          <div class="min-h-0 flex-1">
            <router-outlet />
          </div>
        </main>
      </div>
    </div>
  `,
})
export class Layout {
  private readonly palette = viewChild.required<ElementRef<HTMLDialogElement>>("palette");
  private readonly destroy = inject(DestroyRef);
  ngAfterViewInit() {
    const stop = followSystem(() => preferences().interactions);
    const unbind = bindCommands(this.palette().nativeElement);
    this.destroy.onDestroy(() => { stop(); unbind(); });
  }
  protected runCommand(key: string, value?: string) {
    if (key === "mode") setPreference("mode", value === "dark" ? "dark" : "light");
    else setPreference("interactions", key === "reset" ? defaults : readInteractions({ ...preferences().interactions, [key]: value }));
  }
  protected readonly t = t;
  protected readonly shortcut = SIDEBAR_SHORTCUT;
  /** On a small screen: the sidebar is open over the page. */
  protected readonly open = signal(false);
  protected readonly collapsed = computed(() => preferences().sidebarCollapsed);
  protected readonly width = computed(() => preferences().sidebarWidth);
  protected readonly effects = computed(() => preferences().visualEffects);
  /** The veil's CSS variables (visual-effects.css reads them). */
  protected readonly wash = computed(() => visualEffectVars(this.effects()));

  protected readonly beside = computed(() =>
    cn(
      "flex overflow-hidden transition-[width] duration-200 ease-out motion-reduce:transition-none in-data-resizing:transition-none",
      this.collapsed() ? "w-0" : "w-(--sidebar-width)",
    ),
  );

  /** Hides or shows the sidebar beside the page; on small screens, opens or closes it over the page. */
  protected toggle(): void {
    if (globalThis.matchMedia?.(WIDE).matches === false) this.open.update((shown) => !shown);
    else setPreference("sidebarCollapsed", !this.collapsed());
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.palette().nativeElement.open || event.defaultPrevented) return;
    if (event.key === "Escape" && this.open()) {
      this.open.set(false);
      return;
    }
    if (event.key.toLowerCase() !== "b" || event.altKey || event.shiftKey) return;
    if (apple ? !event.metaKey : !event.ctrlKey) return;
    event.preventDefault();
    this.toggle();
  }
}

/** What an address that is no page of the app shows. */
@Component({
  imports: [RouterLink],
  host: { class: "grid h-full place-content-center gap-2 p-6 text-center text-sm" },
  template: `
    <p>{{ t().notFound.text }}</p>
    <a routerLink="/" class="underline underline-offset-3">{{ t().notFound.back }}</a>
  `,
})
export class NotFound {
  protected readonly t = t;
}
