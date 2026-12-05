// The pages the sidebar lists and the title bar names, each named by its
// message in `pages` (i18n/en.ts). To add a page, list it here, declare its
// route in main.ts and give it a name in the messages.
import { DestroyRef, inject, type Signal, signal } from "@angular/core";
import { NavigationEnd, Router } from "@angular/router";
import {
  House,
  type IconNode,
  Info,
  // @bodyshell:if gallery
  LayoutGrid,
  // @bodyshell:end
  Settings,
} from "lucide";

import type { Messages } from "./i18n/index";

export type PageId = keyof Messages["pages"];

export interface PageEntry {
  readonly href: string;
  readonly page: PageId;
  readonly icon: IconNode;
}

/** The pages of the sidebar's list. */
export const PAGES: ReadonlyArray<PageEntry> = [
  { href: "/", page: "home", icon: House },
  // @bodyshell:if gallery
  { href: "/components", page: "components", icon: LayoutGrid },
  // @bodyshell:end
];

/** The pages of the sidebar's foot, as icons beside the mode. */
export const FOOTER_PAGES: ReadonlyArray<PageEntry> = [
  { href: "/settings", page: "settings", icon: Settings },
  { href: "/about", page: "about", icon: Info },
];

/** The page at an address's path, if it is one of the app's. */
export function pageAt(pathname: string): PageId | undefined {
  return [...PAGES, ...FOOTER_PAGES].find((entry) => entry.href === pathname)?.page;
}

/** An address's path: what stands before `?` and `#`. */
const pathOf = (url: string): string => url.split(/[?#]/)[0] || "/";

/**
 * The path of the page open (`/settings`), as a signal that follows the
 * router. Called where Angular can inject: a component's field.
 */
export function injectPath(): Signal<string> {
  const router = inject(Router);
  const path = signal(pathOf(router.url));
  const navigations = router.events.subscribe((event) => {
    if (event instanceof NavigationEnd) path.set(pathOf(event.urlAfterRedirects));
  });
  inject(DestroyRef).onDestroy(() => navigations.unsubscribe());
  return path.asReadonly();
}
