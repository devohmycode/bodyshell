import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { desktopInfo, markDesktop, tellTheme } from "./desktop.ts";
import { createAppRouter } from "./router.ts";
import { followTheme } from "./theme/theme.ts";
import "./motion.css";
// @bodyshell:if styles
import "./surfaceEffects.css";
// @bodyshell:end

async function start(): Promise<void> {
  // In the Electron shell: whether the window has a title bar, and its materials.
  const desktop = await desktopInfo().catch(() => undefined);
  if (desktop !== undefined) markDesktop(desktop);
  followTheme(
    desktop === undefined
      ? undefined
      : ({ dark, background, foreground, material }) =>
          tellTheme({
            dark,
            background,
            foreground,
            ...(material === "none" ? {} : { material }),
          }),
  );
  const container = document.getElementById("root");
  if (container === null) throw new Error("Missing #root element");
  createRoot(container).render(
    <StrictMode>
      <RouterProvider router={createAppRouter()} />
    </StrictMode>,
  );
}

void start();
