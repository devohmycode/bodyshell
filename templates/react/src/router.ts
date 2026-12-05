// The app's pages. Routes are declared in code (no generated route tree): a
// start page, the file browser (the `files` module), the components' gallery
// (the `gallery` module) and the settings. The address keeps
// the page in its fragment (`#/settings`), so the built page works from any
// folder and from the Electron shell alike.
import {
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

import { Layout, NotFound } from "./Layout.tsx";
// @bodyshell:if gallery
import { ComponentsPage } from "./pages/ComponentsPage.tsx";
// @bodyshell:end
// @bodyshell:if files
import { FilesPage } from "./pages/FilesPage.tsx";
// @bodyshell:end
import { HomePage } from "./pages/HomePage.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";

const rootRoute = createRootRoute({ component: Layout, notFoundComponent: NotFound });

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage }),
  // @bodyshell:if gallery
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/components",
    // `family`: the family of components the gallery opens on.
    validateSearch: (search: Record<string, unknown>): { family?: string } =>
      typeof search["family"] === "string" ? { family: search["family"] } : {},
    component: ComponentsPage,
  }),
  // @bodyshell:end
  // @bodyshell:if files
  createRoute({ getParentRoute: () => rootRoute, path: "/files", component: FilesPage }),
  // @bodyshell:end
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/settings",
    // `category`: the category the page opens on (settings/categories.ts).
    validateSearch: (search: Record<string, unknown>): { category?: string } =>
      typeof search["category"] === "string" ? { category: search["category"] } : {},
    component: SettingsPage,
  }),
  // New pages above (create-bodyshell new page).
]);

export function createAppRouter() {
  return createRouter({ routeTree, history: createHashHistory() });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter;
  }
}
