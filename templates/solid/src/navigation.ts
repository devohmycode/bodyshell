// The pages the sidebar lists and the title bar names, each named by its
// message in `pages` (i18n/en.ts). To add a page, list it here, declare its
// route in main.tsx and give it a name in the messages.
// @bodyshell:if gallery
import LayoutGridIcon from "lucide-solid/icons/layout-grid";
// @bodyshell:end
import HouseIcon from "lucide-solid/icons/house";
import InfoIcon from "lucide-solid/icons/info";
import SettingsIcon from "lucide-solid/icons/settings";

import type { Messages } from "./i18n/index.ts";

export type PageId = keyof Messages["pages"];

export interface PageEntry {
  readonly href: string;
  readonly page: PageId;
  readonly icon: typeof HouseIcon;
}

/** The pages of the sidebar's list. */
export const PAGES: ReadonlyArray<PageEntry> = [
  { href: "/", page: "home", icon: HouseIcon },
  // @bodyshell:if gallery
  { href: "/components", page: "components", icon: LayoutGridIcon },
  // @bodyshell:end
];

/** The pages of the sidebar's foot, as icons beside the mode. */
export const FOOTER_PAGES: ReadonlyArray<PageEntry> = [
  { href: "/settings", page: "settings", icon: SettingsIcon },
  { href: "/about", page: "about", icon: InfoIcon },
];

/** The page at an address's path, if it is one of the app's. */
export function pageAt(pathname: string): PageId | undefined {
  return [...PAGES, ...FOOTER_PAGES].find((entry) => entry.href === pathname)?.page;
}
