import { expect, test } from "@playwright/test";
import { gallery } from "./gallery.ts";

for (const scheme of ["light", "dark"] as const) {
  test("legacy " + scheme + " preferences retain visible keyboard focus at double zoom", async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme === "light" ? "dark" : "light" });
    await page.goto(gallery.address("button"));
    await gallery.ready(page);
    const key = await page.evaluate(
      async ({ path, scheme }) => {
        const { STORAGE_KEY } = await import(/* @vite-ignore */ path);
        // A saved choice from before component styling existed.
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: scheme }));
        return STORAGE_KEY as string;
      },
      { path: "/src/preferences.ts", scheme },
    );
    await page.reload();
    await gallery.ready(page);
    const dark = page.locator("html.dark");
    await expect(dark).toHaveCount(scheme === "dark" ? 1 : 0);
    const button = gallery.samples(page).button.enabled;
    // Sample settled focus styles, never the first frame of the previous blur.
    await page.addStyleTag({ content: "html { zoom: 2 } button { transition: none !important }" });
    for (const [contrast, forcedColors] of [
      ["no-preference", "none"],
      ["more", "none"],
      ["no-preference", "active"],
    ] as const) {
      await page.emulateMedia({ contrast, forcedColors });
      await page.keyboard.press("Tab");
      await button.blur();
      const idle = await button.evaluate((element) => getComputedStyle(element).boxShadow);
      await button.focus();
      await button.scrollIntoViewIfNeeded();
      await expect(button).toBeFocused();
      await expect(button).toBeInViewport();
      await expect
        .poll(() =>
          button.evaluate((element, idle) => {
            const css = getComputedStyle(element);
            const outline =
              css.outlineStyle !== "none" &&
              parseFloat(css.outlineWidth) >= 1 &&
              !["transparent", "rgba(0, 0, 0, 0)"].includes(css.outlineColor);
            const ring =
              !matchMedia("(forced-colors: active)").matches && css.boxShadow !== "none" && css.boxShadow !== idle;
            return element.matches(":focus-visible") && (outline || ring);
          }, idle),
        )
        .toBe(true);
    }
    await expect(dark).toHaveCount(scheme === "dark" ? 1 : 0);
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).mode, key)).toBe(scheme);
  });
}
