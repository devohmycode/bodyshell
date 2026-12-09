// The app's pages. Routes are declared in code (no generated route tree): a
// start page, the file browser (the `files` module), the components' gallery
// (the `gallery` module) and the settings. The address keeps
// the page in its fragment (`#/settings`), so the built page works from any
// folder and from the Electron shell alike. The gallery, the file browser and
// the settings load when they are first opened (`lazyRouteComponent`), so the
// start page does not wait for them.
import {
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
} from "@tanstack/react-router";

import { Layout, NotFound } from "./Layout.tsx";
import { HomePage } from "./pages/HomePage.tsx";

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
    component: lazyRouteComponent(() => import("./pages/ComponentsPage.tsx"), "ComponentsPage"),
  }),
  // @bodyshell:end
  // @bodyshell:if files
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/files",
    component: lazyRouteComponent(() => import("./pages/FilesPage.tsx"), "FilesPage"),
  }),
  // @bodyshell:end
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/settings",
    // `category`: the category the page opens on (settings/categories.ts).
    validateSearch: (search: Record<string, unknown>): { category?: string } =>
      typeof search["category"] === "string" ? { category: search["category"] } : {},
    component: lazyRouteComponent(() => import("./pages/SettingsPage.tsx"), "SettingsPage"),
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
