// The app's start: the look follows the preferences, then the pages render.
// Routes are declared here: a start page, the components' gallery (the
// `gallery` module), the settings and the About page. The address keeps the
// page in its fragment (`#/settings`), so the built page works from any folder
// and from the desktop shell alike. To add a page, see navigation.ts.
import { HashRouter, Route } from "@solidjs/router";
import { render } from "solid-js/web";

import { Layout, NotFound } from "./Layout.tsx";
import { AboutPage } from "./pages/AboutPage.tsx";
// @bodyshell:if gallery
import { ComponentsPage } from "./pages/ComponentsPage.tsx";
// @bodyshell:end
import { HomePage } from "./pages/HomePage.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";
// @bodyshell:if desktop
import { isTauri, tellWindow } from "./platform/window.ts";
// @bodyshell:end
import { followTheme } from "./theme/theme.ts";

// @bodyshell:if desktop
// In the desktop shell, the window takes the page's background.
followTheme(isTauri ? (look) => void tellWindow(look) : undefined);
// @bodyshell:else
followTheme();
// @bodyshell:end

const container = document.getElementById("root");
if (container === null) throw new Error("Missing #root element");

render(
  () => (
    <HashRouter root={Layout}>
      <Route path="/" component={HomePage} />
      {/* @bodyshell:if gallery */}
      <Route path="/components" component={ComponentsPage} />
      {/* @bodyshell:end */}
      <Route path="/settings" component={SettingsPage} />
      <Route path="/about" component={AboutPage} />
      <Route path="*" component={NotFound} />
    </HashRouter>
  ),
  container,
);
