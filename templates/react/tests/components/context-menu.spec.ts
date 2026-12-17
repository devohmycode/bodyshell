import { expect, test, type Locator, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/#/components?family=interface");
  await expect(page.getByRole("button", { name: "Brief.pdf" })).toBeVisible();
});

const file = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("right-click preserves a multi-selection and explains disabled actions", async ({ page }) => {
  const notes = file(page, "Notes.txt");
  await notes.click();
  await notes.click({ button: "right" });
  const menu = page.getByRole("menu");
  await expect(menu.getByText("Brief.pdf, Notes.txt")).toBeVisible();
  const rename = menu.getByRole("menuitem", { name: /^Rename/ });
  await expect(rename).toBeDisabled();
  await expect(rename).toHaveAccessibleDescription("Select a single file to rename it.");
  await expect(menu.getByText("Pinning requires a saved workspace.")).toBeVisible();
  await menu.getByRole("menuitem", { name: "Copy" }).click();
  await expect(page.getByText("Copied Brief.pdf, Notes.txt", { exact: true })).toBeVisible();
  await file(page, "Draft.md").click({ button: "right" });
  await expect(menu.getByText("Draft.md", { exact: true })).toBeVisible();
  await expect(rename).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(file(page, "Draft.md")).toBeFocused();
});

test("focus returns as soon as the menu closes, not after its fade", async ({ page }) => {
  const draft = file(page, "Draft.md");
  await draft.click({ button: "right" });
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  // Checked before the closing animation could end.
  expect(await page.evaluate(() => document.activeElement?.textContent?.includes("Draft.md"))).toBe(true);

  // A palette opened at once keeps its focus when the menu finishes fading out.
  await draft.click({ button: "right" });
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+K");
  const search = page.locator('[data-slot="command-palette"]').getByRole("combobox");
  await expect(search).toBeFocused();
  await page.waitForTimeout(400);
  await expect(search).toBeFocused();
});

test("keyboard opening targets focus and Escape unwinds one level at a time", async ({ page }) => {
  const notes = file(page, "Notes.txt");
  await notes.press("Shift+F10");
  const menu = page.getByRole("menu");
  await expect(menu.getByText("Notes.txt", { exact: true })).toBeVisible();
  await page.keyboard.press("Home");
  const view = page.getByRole("menuitem", { name: "View", exact: true });
  await expect(view).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(menu).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(1);
  await expect(view).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(notes).toBeFocused();
  await notes.press("ContextMenu");
  await expect(menu.getByText("Notes.txt", { exact: true })).toBeVisible();
});

async function fits(page: Page, menu: Locator) {
  const viewport = page.viewportSize()!;
  await expect(menu).toBeVisible();
  await expect
    .poll(async () => {
      const box = await menu.boundingBox();
      return (
        !!box &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= viewport.width &&
        box.y + box.height <= viewport.height
      );
    })
    .toBe(true);
}

test("double CSS zoom keeps keyboard and pointer menus in the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1250, height: 840 });
  await page.addStyleTag({ content: "html { zoom: 2 }" });
  const notes = file(page, "Notes.txt");
  await notes.scrollIntoViewIfNeeded();
  await notes.press("Shift+F10");
  const menu = page.getByRole("menu");
  await fits(page, menu);
  await expect.poll(() => menu.evaluate((node) => node.currentCSSZoom)).toBe(2);
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await fits(page, page.getByRole("menu", { name: "View", exact: true }));
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem", { name: "View", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(notes).toBeFocused();
  await notes.click({ button: "right" });
  await fits(page, menu);
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Delete the selected files?" });
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(notes).toBeFocused();
});

test("menus fit near the bottom right and keep checkbox and radio state", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 440 });
  const draft = file(page, "Draft.md");
  await draft.evaluate((button) => button.scrollIntoView({ block: "end", behavior: "instant" }));
  const box = (await draft.boundingBox())!;
  await draft.click({ button: "right", position: { x: box.width - 6, y: box.height - 6 } });
  await fits(page, page.getByRole("menu"));
  const view = page.getByRole("menuitem", { name: "View", exact: true });
  await view.click();
  await fits(page, page.getByRole("menu", { name: "View", exact: true }));
  const toggle = page.getByRole("menuitemcheckbox", { name: "Show file extensions" });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  const list = page.getByRole("menuitemradio", { name: "List" });
  const grid = page.getByRole("menuitemradio", { name: "Grid" });
  await expect(list).toBeChecked();
  await grid.click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await file(page, "Draft").click({ button: "right" });
  await view.click();
  await expect(grid).toBeChecked();
  await expect(list).not.toBeChecked();
  await expect(toggle).not.toBeChecked();
});

test("deletion requires confirmation and hands focus to a surviving file", async ({ page }) => {
  const notes = file(page, "Notes.txt");
  await notes.click();
  await notes.press("Shift+F10");
  const remove = page.getByRole("menuitem", { name: "Delete" });
  await remove.click();
  const dialog = page.getByRole("dialog", { name: "Delete the selected files?" });
  await expect(dialog).toContainText("Brief.pdf, Notes.txt");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(notes).toBeFocused();
  await notes.click({ button: "right" });
  await remove.click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(file(page, "Brief.pdf")).toHaveCount(0);
  await expect(notes).toHaveCount(0);
  await expect(file(page, "Draft.md")).toBeFocused();
  await file(page, "Restore sample files").click();
  await expect(file(page, "Brief.pdf")).toBeFocused();
});

test.describe("touch", () => {
  test.use({ hasTouch: true });
  test("a long press targets the file under the finger", async ({ page }) => {
    const draft = file(page, "Draft.md");
    await draft.scrollIntoViewIfNeeded();
    const box = (await draft.boundingBox())!;
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    const menu = page.getByRole("menu");
    await expect(menu.getByText("Draft.md", { exact: true })).toBeVisible();
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    // The menu still opens when the finger lifts; a tap during its entrance can land beside the moving item.
    await menu.evaluate((element) => Promise.all(element.getAnimations({ subtree: true }).map((a) => a.finished)));
    await expect(menu.getByText("Draft.md", { exact: true })).toBeVisible();
    await menu.getByRole("menuitem", { name: "Copy" }).tap();
    await expect(page.getByText("Copied Draft.md", { exact: true })).toBeVisible();
  });
});
