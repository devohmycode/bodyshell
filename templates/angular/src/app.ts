// The app's names. create-bodyshell gave them the new app's own; README.md
// (Renaming the app) lists the other places that repeat them.
import { version } from "../package.json";

/** The app's name, in the title bar, the About page and the window. */
export const APP_NAME = "Bodyshell Angular";

/** The app's mark in the title bar: the first letter of its name. */
export const APP_MARK = "B";

/**
 * What this app's keys in localStorage start with (preferences.ts,
 * theme/theme.ts, the script in index.html): two apps made from the template
 * do not share their settings.
 */
export const STORAGE_PREFIX = "bodyshell-angular";

/** The app's version: package.json's, read when the app is built. */
export const APP_VERSION: string = version;
