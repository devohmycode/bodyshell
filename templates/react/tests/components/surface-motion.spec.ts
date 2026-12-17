import { expect, test } from "@playwright/test";
import { gallery } from "./gallery.ts";

for (const kind of ["dialog", "dropdown-menu", "sheet"] as const) {
  test(kind + " can reopen during dismissal and then releases the page", async ({ page }) => {
    await page.goto(kind === "sheet" ? "/#/components?family=interface" : gallery.address(kind));
    const trigger =
      kind === "sheet"
        ? page.getByRole("button", { name: "Open a sheet", exact: true })
        : gallery.samples(page)[kind].trigger;
    const panel = page.getByRole(kind === "dropdown-menu" ? "menu" : "dialog");
    await trigger.click();
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    // Simulate a second request from the application before an exit has had time to finish.
    await trigger.evaluate((button) => (button as HTMLElement).click());
    await expect(panel).toHaveCount(1);
    await expect(panel).toHaveAttribute("data-open", "");
    await page.keyboard.press("Escape");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(panel).toHaveCount(0);
    await expect(page.locator("body")).not.toHaveCSS("pointer-events", "none");
    await trigger.click({ trial: true });
    await expect(
      page.locator("[data-slot=dialog-overlay], [data-slot=sheet-content], [data-slot=dropdown-menu-content]"),
    ).toHaveCount(0);
  });
}

test("list changes keep selection, viewport and one live row per key", async ({ page }) => {
  await page.goto(gallery.address("list"));
  const list = gallery.samples(page).list.listbox;
  const rows = list.getByRole("option");
  const swap = page.getByRole("button", { name: "Swap first two", exact: true });
  const hide = page.getByRole("button", { name: "Hide a row", exact: true });
  const restore = page.getByRole("button", { name: "Restore row", exact: true });
  await expect(list).toBeVisible();
  // Count starts even if a busy browser finishes a short movement before the next assertion.
  await list.evaluate((element) => {
    const start = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = start.call(this, frames, options);
      if (animation.id === "ui-motion" && element.contains(this) && this.hasAttribute("data-list-key")) {
        element.dataset["moves"] = String(Number(element.dataset["moves"] ?? 0) + 1);
      }
      return animation;
    };
  });
  const original = await rows.allTextContents();
  const selected = list.getByRole("option", { selected: true });
  const label = await selected.innerText();
  const top = await list.evaluate((el) => {
    el.scrollTop = 18;
    return el.scrollTop;
  });
  expect(top).toBeGreaterThan(0);
  await swap.click();
  await expect(rows.first()).toHaveText(original[1]!);
  await expect(list).toHaveAttribute("data-moves", /[1-9]/);
  await hide.click();
  await expect(rows).toHaveCount(original.length - 1);
  await restore.click();
  await swap.click();
  await expect(rows).toHaveText(original);
  await expect(selected).toHaveText(label, { useInnerText: true });
  expect(await list.evaluate((el) => el.scrollTop)).toBe(top);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
  const starts = await list.getAttribute("data-moves");
  await swap.click();
  expect(await list.getAttribute("data-moves")).toBe(starts);
  expect(
    await list.evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.id === "ui-motion").length),
  ).toBe(0);
});
