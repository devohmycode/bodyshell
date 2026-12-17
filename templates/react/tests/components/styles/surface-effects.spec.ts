import { expect, test } from "@playwright/test";
import { gallery } from "../gallery.ts";
import { emulate } from "./media.ts";

const address = "/#/settings?category=appearance";
const wash = "[data-visual-wash]";

test.beforeEach(({ page }) => emulate(page));

test("the master switch stops the wash and restores the chosen surface after reload", async ({ page }) => {
  await emulate(page, { colorScheme: "dark" });
  await page.goto(address);
  const master = page.locator("#effects-enabled");
  const root = page.locator("html");
  await expect(master).toBeChecked();
  await expect(root).not.toHaveAttribute("data-surface-effect");
  await page.locator("#setting-visual-effects").check();
  await expect(page.locator(wash)).toHaveCount(1);
  await page.locator("#surface-material").selectOption("glass");
  await page.locator("#surface-blur").press("End");
  await page.locator("#surface-opacity").press("Home");
  await expect(page.locator(".surface-settings [role=status]")).toContainText("Opacity raised");
  await expect(page.locator(".surface-example")).toHaveCSS("backdrop-filter", "blur(40px)");
  await master.click();
  await expect(page.locator(wash)).toHaveCount(0);
  await expect(root).toHaveAttribute("data-effects-off", "");
  await page.reload();
  await expect(master).not.toBeChecked();
  await expect(page.locator(wash)).toHaveCount(0);
  await master.click();
  await expect(page.locator("#surface-material")).toHaveValue("glass");
  await expect(page.locator("#surface-blur")).toHaveValue("40");
  await expect(page.locator("#surface-opacity")).toHaveValue("50");
  await expect(page.locator(wash)).toHaveCount(1);
  await page.goto(gallery.address("card"));
  const card = gallery.samples(page).card.root;
  await expect(card).toHaveCSS("backdrop-filter", "blur(40px)");
  await emulate(page, { contrast: "more" });
  await expect(card).toHaveCSS("backdrop-filter", "none");
  await expect(card).toHaveCSS("box-shadow", "none");
  await expect(page.locator(wash)).toHaveCount(0);
  await emulate(page, { contrast: "no-preference" });
  await expect(card).toHaveCSS("backdrop-filter", "blur(40px)");
});

test("no backdrop filter keeps the saved intent but uses a solid preview", async ({ page }) => {
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (name: string, value?: string) =>
      name.includes("backdrop-filter") ? false : value === undefined ? supports(name) : supports(name, value);
  });
  await page.goto(address);
  await page.locator("#surface-material").selectOption("glass");
  await expect(page.locator("html")).toHaveAttribute("data-surface-effect", "opaque");
  await expect(page.locator(".surface-example")).toHaveCSS("backdrop-filter", "none");
  await expect(page.locator(".surface-settings [role=status]")).toContainText("Backdrop blur is unavailable");
  await expect(page.locator(wash)).toHaveCount(0);
});

// @bodyshell:if glass
test("a live accessibility change releases glass canvases without losing a control", async ({ page }) => {
  await page.goto("/#/components?family=glass");
  const stage = page.locator("[data-slot=glass-stage]").first();
  await expect(stage).toBeVisible();
  const canvas = stage.locator(":scope > canvas");
  await expect.poll(() => canvas.evaluate((el) => (el as HTMLCanvasElement).width)).toBeGreaterThan(1);
  await emulate(page, { contrast: "more" });
  for (const slot of ["glass-card", "glass-button"]) {
    const control = page.locator("[data-slot=" + slot + "]").first();
    await expect(control).toHaveCSS("backdrop-filter", "none");
    await expect
      .poll(() =>
        control.evaluate((element) => {
          const ctx = document.createElement("canvas").getContext("2d")!;
          ctx.fillStyle = getComputedStyle(element).backgroundColor;
          ctx.fillRect(0, 0, 1, 1);
          return ctx.getImageData(0, 0, 1, 1).data[3];
        }),
      )
      .toBe(255);
  }
  await emulate(page, { contrast: "no-preference", forcedColors: "active" });
  await expect(stage).toHaveAttribute("data-glass", "css");
  await expect(canvas).toBeHidden();
  await expect(canvas).toHaveAttribute("width", "1");
  await expect(page.locator("[data-slot=glass-button]").first()).toBeVisible();
  await emulate(page, { forcedColors: "none" });
  await expect.poll(() => canvas.evaluate((el) => (el as HTMLCanvasElement).width)).toBeGreaterThan(1);
});
// @bodyshell:end
