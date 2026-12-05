// The title bar: the button that shows or hides the sidebar, the app's mark
// and name, the page on screen and, in the desktop shell, the window's
// buttons. `data-tauri-drag-region` lets the bar move the frameless Tauri
// window; it does nothing in a browser.
import { Component, computed, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import {
  Menu,
  // @bodyshell:if desktop
  Minus,
  // @bodyshell:end
  PanelLeftClose,
  PanelLeftOpen,
  // @bodyshell:if desktop
  Square,
  X,
  // @bodyshell:end
} from "lucide";

import { APP_MARK, APP_NAME } from "./app";
import { Button } from "./components/ui/button";
import { Icon } from "./components/ui/icon";
import { t } from "./i18n/index";
import { injectPath, pageAt } from "./navigation";
// @bodyshell:if desktop
import { closeWindow, isTauri, minimizeWindow, toggleMaximizeWindow } from "./platform/window";

const WINDOW_BUTTON =
  "grid w-11 place-items-center text-muted-foreground outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 focus-visible:text-foreground [&_svg]:pointer-events-none";
// @bodyshell:end

@Component({
  selector: "header[appTitleBar]",
  imports: [Button, Icon, RouterLink],
  host: {
    "data-tauri-drag-region": "",
    class:
      "flex h-10 shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar ps-2 text-sidebar-foreground select-none",
  },
  template: `
    <button
      appButton
      variant="ghost"
      size="icon-sm"
      class="md:hidden"
      [attr.aria-label]="t().sidebar.open"
      [title]="t().sidebar.open"
      (click)="openSidebar.emit()"
    >
      <svg [appIcon]="icons.menu"></svg>
    </button>
    <button
      appButton
      variant="ghost"
      size="icon-sm"
      class="hidden md:inline-flex"
      [attr.aria-label]="toggleLabel()"
      [attr.aria-expanded]="!collapsed()"
      [title]="toggleLabel()"
      (click)="toggleSidebar.emit()"
    >
      @if (collapsed()) {
        <svg [appIcon]="icons.show"></svg>
      } @else {
        <svg [appIcon]="icons.hide"></svg>
      }
    </button>
    <a
      routerLink="/"
      class="flex items-center gap-2 rounded-md text-sm font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        aria-hidden="true"
        class="grid size-6 place-items-center rounded-md bg-primary text-xs font-semibold text-primary-foreground"
        >{{ mark }}</span
      >
      {{ name }}
    </a>
    <span
      data-tauri-drag-region
      class="min-w-0 flex-1 self-stretch truncate text-sm leading-10 text-muted-foreground"
      >{{ pageName() }}</span
    >
    <!-- @bodyshell:if desktop -->
    @if (inTauri) {
      <!-- Minimize, maximize and close, at the bar's right end: the window has no frame of its own. -->
      <div class="flex self-stretch">
        <button
          type="button"
          [class]="windowButton"
          [attr.aria-label]="t().window.minimize"
          [title]="t().window.minimize"
          (click)="minimize()"
        >
          <svg [appIcon]="windowIcons.minimize" class="size-4"></svg>
        </button>
        <button
          type="button"
          [class]="windowButton"
          [attr.aria-label]="t().window.maximize"
          [title]="t().window.maximize"
          (click)="toggleMaximize()"
        >
          <svg [appIcon]="windowIcons.maximize" class="size-3"></svg>
        </button>
        <button
          type="button"
          [class]="closeButton"
          [attr.aria-label]="t().window.close"
          [title]="t().window.close"
          (click)="close()"
        >
          <svg [appIcon]="windowIcons.close" class="size-4"></svg>
        </button>
      </div>
    }
    <!-- @bodyshell:end -->
  `,
})
export class TitleBar {
  /** The sidebar is hidden beside the page (from the `md` width). */
  readonly collapsed = input.required<boolean>();
  /** How the sidebar's shortcut shows: "Ctrl+B" or "⌘B". */
  readonly shortcut = input.required<string>();
  readonly toggleSidebar = output<void>();
  /** On a small screen: opens the sidebar over the page. */
  readonly openSidebar = output<void>();

  protected readonly t = t;
  protected readonly mark = APP_MARK;
  protected readonly name = APP_NAME;
  protected readonly icons = { menu: Menu, show: PanelLeftOpen, hide: PanelLeftClose };
  private readonly path = injectPath();

  protected readonly pageName = computed(() => {
    const page = pageAt(this.path());
    return page === undefined ? undefined : t().pages[page];
  });

  protected readonly toggleLabel = computed(() =>
    this.collapsed() ? t().sidebar.show(this.shortcut()) : t().sidebar.hide(this.shortcut()),
  );
  // @bodyshell:if desktop

  protected readonly inTauri = isTauri;
  protected readonly windowIcons = { minimize: Minus, maximize: Square, close: X };
  protected readonly windowButton = WINDOW_BUTTON;
  protected readonly closeButton = `${WINDOW_BUTTON} hover:bg-destructive hover:text-white focus-visible:bg-destructive focus-visible:text-white`;

  protected minimize(): void {
    void minimizeWindow();
  }

  protected toggleMaximize(): void {
    void toggleMaximizeWindow();
  }

  protected close(): void {
    void closeWindow();
  }
  // @bodyshell:end
}
