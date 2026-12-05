// The app's start: the look and the page's language follow the preferences,
// then the pages render. Routes are declared here: a start page, the
// components' gallery (the `gallery` module), the settings and the About
// page; each one but the start page loads when it is first opened. The
// address keeps the page in its fragment (`#/settings`), so the built page
// works from any folder and from the desktop shell alike. To add a page, see
// navigation.ts.
import { provideAppInitializer, provideBrowserGlobalErrorListeners } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  provideRouter,
  type Routes,
  withComponentInputBinding,
  withHashLocation,
} from "@angular/router";

import { followLanguage } from "./i18n/index";
import { Layout, NotFound } from "./layout";
import { HomePage } from "./pages/home-page";
// @bodyshell:if desktop
import { isTauri, tellWindow } from "./platform/window";
// @bodyshell:end
import { followTheme } from "./theme/theme";

const routes: Routes = [
  { path: "", component: HomePage },
  // @bodyshell:if gallery
  {
    path: "components",
    loadComponent: () => import("./pages/components-page").then((page) => page.ComponentsPage),
  },
  // @bodyshell:end
  {
    path: "settings",
    loadComponent: () => import("./pages/settings-page").then((page) => page.SettingsPage),
  },
  {
    path: "about",
    loadComponent: () => import("./pages/about-page").then((page) => page.AboutPage),
  },
  { path: "**", component: NotFound },
];

bootstrapApplication(Layout, {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // A page takes what follows `?` in its address as inputs (`?category=appearance`).
    provideRouter(routes, withHashLocation(), withComponentInputBinding()),
    provideAppInitializer(() => {
      followLanguage();
      // @bodyshell:if desktop
      // In the desktop shell, the window takes the page's background.
      followTheme(isTauri ? (look) => void tellWindow(look) : undefined);
      // @bodyshell:else
      followTheme();
      // @bodyshell:end
    }),
  ],
}).catch((error: unknown) => console.error(error));
