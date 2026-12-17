import { expect, test } from "@playwright/test";
import { gallery } from "./gallery.ts";

test("the live dialog keeps its draft and focus through palette and size changes", async ({ page }) => {
  await page.goto(gallery.address("dialog"));
  const { trigger } = gallery.samples(page).dialog;
  await trigger.click();
  const dialog = page.getByRole("dialog");
  const field = dialog.getByRole("textbox");
  await field.fill("Work in progress");
  const root = page.locator("html");
  const dark = await root.evaluate((el) => el.classList.contains("dark"));
  await page.evaluate(
    async ({ path, mode }) => {
      const source = await import(/* @vite-ignore */ path);
      source.setPreference("mode", mode);
    },
    { path: "/src/preferences.ts", mode: dark ? "light" : "dark" },
  );
  await expect.poll(() => root.evaluate((el) => el.classList.contains("dark"))).toBe(!dark);
  expect(await root.evaluate((el) => el.matches(":active-view-transition"))).toBe(false);
  await page.setViewportSize({ width: 660, height: 600 });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("Work in progress");
  await expect(dialog).toHaveCount(1);
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("committed pages never disappear or accumulate entrances", async ({ page }) => {
  const address = gallery.address("dialog");
  await page.goto(address);
  const host = page.locator("[data-page-content]");
  await expect(gallery.samples(page).dialog.trigger).toBeVisible();
  // Hold entrances open to force the next navigation to interrupt the previous one.
  await host.evaluate((el) => {
    const animate = el.animate.bind(el);
    el.animate = (frames, options) => {
      const result = animate(frames, options);
      result.pause();
      el.dataset["starts"] = String(Number(el.dataset["starts"] ?? 0) + 1);
      return result;
    };
  });
  const count = () => host.evaluate((el) => el.getAnimations().length);
  await page.goto("/#/settings?category=appearance");
  await expect(host).toHaveAttribute("data-starts", "1");
  await expect(host.getByRole("heading").first()).toBeVisible();
  await page.goto(address);
  await expect(host).toHaveAttribute("data-starts", "2");
  await expect(gallery.samples(page).dialog.trigger).toBeVisible();
  expect(await count()).toBe(1);
  expect(await host.evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.8);
  await page.setViewportSize({ width: 750, height: 610 });
  await expect.poll(count).toBe(0);
  await expect(host).toHaveCSS("opacity", "1");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  await page.goto("/#/settings?category=appearance");
  await expect(host.getByRole("heading").first()).toBeVisible();
  await expect(host).toHaveAttribute("data-starts", "2");
  expect(await count()).toBe(0);
});
