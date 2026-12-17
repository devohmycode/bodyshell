import { expect, test, type Page } from "@playwright/test";

const address = "/#/settings?category=appearance";

async function choose(page: Page, setting: "Motion" | "Theme", value: string) {
  await page.locator(setting === "Motion" ? "#setting-motion" : "#setting-mode").selectOption(value.toLowerCase());
}

test("motion overrides persist and switching themes works with all animations off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(address);
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-motion", "full");
  await choose(page, "Motion", "Reduced");
  await expect(root).toHaveAttribute("data-motion", "reduced");
  await choose(page, "Motion", "Off");
  await expect(root).toHaveAttribute("data-motion", "off");
  await page.reload();
  await expect(root).toHaveAttribute("data-motion", "off");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await choose(page, "Theme", "Dark");
  await expect(root).toHaveClass(/\bdark\b/);
  await expect(root).toHaveAttribute("data-motion", "off");
  await choose(page, "Motion", "System");
  await expect(root).toHaveAttribute("data-motion", "reduced");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(root).toHaveAttribute("data-motion", "full");
});

test("a live reduction skips a theme transition without losing the new palette", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(address);
  const root = page.locator("html");
  await choose(page, "Theme", "Light");
  await expect(root).not.toHaveClass(/\bdark\b/);
  const transitioning = () => page.evaluate(() => document.documentElement.matches(":active-view-transition"));
  await expect.poll(transitioning).toBe(false);
  await page.addStyleTag({
    content:
      "::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 60s !important }",
  });
  await choose(page, "Theme", "Dark");
  await expect(root).toHaveClass(/\bdark\b/);
  await expect.poll(transitioning).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(transitioning).toBe(false);
  await expect(root).toHaveClass(/\bdark\b/);
  await choose(page, "Theme", "Light");
  await expect(root).not.toHaveClass(/\bdark\b/);
  expect(await transitioning()).toBe(false);
});

// @bodyshell:if glass
test("a live reduction stops Glass without moving focus or replaying a spinner", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(address);
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-motion", "full");
  await page.evaluate(async (path) => {
    const { spinElement } = await import(/* @vite-ignore */ path);
    const button = document.createElement("button");
    button.id = "pending";
    document.body.append(button);
    button.focus();
    spinElement(button);
  }, "/src/components/ui/lib/glass/motion.ts");
  const button = page.locator("#pending");
  const running = () => button.evaluate((element) => element.getAnimations().length);
  await expect.poll(running).toBe(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(running).toBe(0);
  await expect(button).toBeFocused();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(root).toHaveAttribute("data-motion", "full");
  expect(await running()).toBe(0);
});
// @bodyshell:end
