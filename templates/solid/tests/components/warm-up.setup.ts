// Opens each part of the Components page once, before the tests run side by
// side: a dev server may build a page on its first visit (Vite prepares the
// dependencies it finds, then reloads the page). The same file in every web
// template.
import { test } from "@playwright/test";

import { BASE_COMPONENTS } from "./checks.ts";
import { gallery } from "./gallery.ts";

test("the Components page is served", async ({ page }) => {
  for (const part of new Set(BASE_COMPONENTS.map((name) => gallery.address(name)))) {
    await page.goto(part);
    await gallery.ready(page);
  }
});
