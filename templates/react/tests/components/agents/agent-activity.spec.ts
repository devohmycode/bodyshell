import { expect, test } from "@playwright/test";

test("parallel calls keep their own results and the error filter stays inside its run", async ({ page }) => {
  await page.goto("/#/components?family=agents");
  const run = page.getByRole("button", { name: "Run 1 · 1.4 s", exact: true });
  await expect(run).toHaveAttribute("aria-expanded", "false");
  await run.click();
  const reads = page.getByRole("button", { name: /read_file/ });
  await expect(reads).toHaveCount(2);
  await expect(reads.first()).toHaveAccessibleName(/0\.8 s/);
  await expect(reads.last()).toHaveAccessibleName(/0\.3 s/);
  await reads.last().click();
  await expect(page.getByText("const SPECS = [ … ]", { exact: true })).toBeVisible();
  await reads.first().click();
  await expect(
    page.getByText("export function derivePalette(background: string, accent: string)", { exact: true }),
  ).toBeVisible();
  const filter = page.getByRole("button", { name: "Errors only" });
  await filter.click();
  await expect(reads).toHaveCount(0);
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /check_contrast/ }).click();
  await expect(page.getByText("The contrast checker could not start.")).toBeVisible();
  await filter.click();
  await expect(reads).toHaveCount(2);
  await run.click();
  await expect(reads.first()).toBeHidden();
});

test("returning from the second run focuses its question and leaves earlier activity intact", async ({ page }) => {
  await page.goto("/#/components?family=agents");
  await page.getByRole("button", { name: "Change the font", exact: true }).click();
  const second = page.getByRole("button", { name: /^Run 2\b/ });
  await expect(second).toHaveAttribute("aria-expanded", "true", { timeout: 10000 });
  await expect(page.getByRole("button", { name: /check_contrast/ })).toBeVisible();
  await page.getByRole("button", { name: "Errors only" }).click();
  await expect(page.getByRole("status").filter({ hasText: "No errors in this run" })).toBeVisible();
  await page.getByRole("button", { name: "Back to message" }).click();
  const messages = page.getByRole("log").locator('[data-from="user"]');
  await expect(messages.last()).toBeFocused();
  await expect(messages.last()).toContainText("Change the font");
  await expect(messages.last()).toBeInViewport();
  const first = page.getByRole("group", { name: "Run 1", exact: true });
  await first.getByRole("button", { name: /^Run 1\b/ }).click();
  await expect(first.getByRole("button", { name: /read_file/ })).toHaveCount(2);
  await first.getByRole("button", { name: "Back to message" }).click();
  await expect(messages.first()).toBeFocused();
  await expect(messages.first()).toBeInViewport();
});

test("while it works, the activity follows new rows only when the reader is at the end", async ({ page }) => {
  await page.goto("/#/components?family=agents");
  await page
    .getByText("Agent activity", { exact: true })
    .locator("..")
    .getByRole("button", { name: "Replay", exact: true })
    .click();
  const rows = page.locator('[data-slot="agent-activity"][data-status="working"] ol');
  await expect(rows.locator("li")).toHaveCount(1);
  // A short box, so that a few rows already scroll.
  await rows.evaluate((list) => {
    list.style.maxHeight = "40px";
  });
  await expect(rows.locator("li")).toHaveCount(2);
  const fromEnd = () => rows.evaluate((list) => list.scrollHeight - list.scrollTop - list.clientHeight);
  await expect.poll(fromEnd).toBeLessThanOrEqual(1);

  // Reading an older row: a new one does not pull the box down.
  await rows.evaluate((list) => list.scrollTo({ top: 0 }));
  await expect(rows.locator("li")).toHaveCount(3);
  expect(await rows.evaluate((list) => list.scrollTop)).toBe(0);

  // Back at the end, it follows again.
  await rows.evaluate((list) => list.scrollTo({ top: list.scrollHeight }));
  await expect(rows.locator("li")).toHaveCount(4);
  await expect.poll(fromEnd).toBeLessThanOrEqual(1);
});
