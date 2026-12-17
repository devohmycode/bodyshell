import { expect, test } from "@playwright/test";
import { gallery } from "./gallery.ts";

test.use({ hasTouch: true, reducedMotion: "no-preference" });

test("each verification code input announces its position", async ({ page }) => {
  await page.goto("/#/components?family=interface");
  const cells = page.getByRole("group", { name: "Verification code" }).getByRole("textbox");
  await expect(cells).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    await expect(cells.nth(i)).toHaveAccessibleName(`Verification code, character ${i + 1} of 6`);
  }
});

test("press and validation follow the held input and the latest answer", async ({ page }) => {
  await page.goto(gallery.address("button"));
  const button = gallery.samples(page).button.enabled;
  await button.focus();
  await page.keyboard.down("Space");
  await expect(button).toHaveCSS("translate", "0px 1px");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(button).toHaveCSS("translate", "none");
  await expect(button).toHaveCSS("opacity", "0.85");
  await page.keyboard.up("Space");
  await expect(button).toHaveCSS("opacity", "1");
  await button.hover();
  await page.mouse.down();
  await expect(button).toHaveCSS("opacity", "0.85");
  await page.mouse.up();
  await button.tap();
  await expect(button).toHaveCSS("opacity", "1");
  await page.goto(gallery.address("text-field"));
  const { field, wrongText, error, hint } = gallery.samples(page)["text-field"];
  await field.tap();
  await field.fill(wrongText);
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(new RegExp(error));
  await field.fill("");
  await field.fill(wrongText);
  await field.fill("valid@example.org");
  await expect(field).not.toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(hint);
  await expect(field).toBeFocused();
});

test("one marker follows the selected tab through rapid changes and resizing", async ({ page }) => {
  await page.goto(gallery.address("tabs"));
  const { list } = gallery.samples(page).tabs;
  const tabs = list.getByRole("tab");
  const marker = list.locator("[data-slot=tabs-indicator]");
  const alignment = () =>
    list.evaluate((element) => {
      const bar = element.querySelector("[data-slot=tabs-indicator]")!.getBoundingClientRect();
      const tab = element.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
      return Math.max(Math.abs(tab.left - bar.left), Math.abs(tab.width - bar.width));
    });
  await expect(marker).toHaveCount(1);
  await tabs.nth(1).tap();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await tabs.first().click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
  await expect(tabs.nth(2)).toBeFocused();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(alignment).toBeLessThan(1.5);
  await tabs.nth(1).evaluate((element) => {
    element.style.paddingInline = "25px";
  });
  await expect.poll(alignment).toBeLessThan(1.5);
  await expect(marker).toHaveCSS("transition-duration", "0s");
});

// @bodyshell:if agents
test("only the latest copy reports a result, once per burst", async ({ page }) => {
  await page.goto("/#/components?family=agents");
  const block = page.locator("[data-slot=code-block]").first();
  const button = block.getByRole("button", { name: "Copy", exact: true });
  const status = block.getByRole("status").last();
  await status.evaluate((node) => {
    let count = 0;
    new MutationObserver(() => {
      if (node.textContent) node.setAttribute("data-notices", String(++count));
    }).observe(node, { childList: true, characterData: true, subtree: true });
    // An older request fails after a newer success. It must not try the fallback.
    let rejectFirst: (() => void) | undefined;
    let writes = 0;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          writes++;
          if (writes === 1)
            return new Promise<void>((_, reject) => {
              rejectFirst = reject;
            });
          if (writes === 3) rejectFirst?.();
          if (writes === 4) throw Error();
        },
      },
    });
    document.execCommand = () => {
      node.setAttribute("data-fallback", "yes");
      return false;
    };
  });
  await button.click();
  await button.press("Enter");
  await expect(status).toHaveText("Copied");
  await button.tap();
  await expect(status).toHaveText("Copied");
  await expect(status).toHaveAttribute("data-notices", "1");
  await expect(status).not.toHaveAttribute("data-fallback", "yes");
  await button.press("Space");
  await expect(status).toHaveText("Could not copy");
  await expect(status).toHaveAttribute("data-notices", "2");
  await expect(status).toHaveAttribute("data-fallback", "yes");
  await expect(button).toBeFocused();
  await expect(button).toHaveAccessibleName("Copy");
});
// @bodyshell:end
