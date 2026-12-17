import { expect, test } from "@playwright/test";

test("the conversation announces milestones once while the response grows", async ({ page }) => {
  await page.goto("/#/components?family=agents");
  const log = page.getByRole("log");
  await expect(log).toHaveAttribute("aria-live", "off");
  const summary = log.locator("..").locator(":scope > [role=status]");
  await expect(summary).toHaveText("");
  const changes = await summary.evaluateHandle((node) => {
    const seen: string[] = [];
    new MutationObserver(() => seen.push(node.textContent ?? "")).observe(node, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    return seen;
  });
  await page.getByRole("button", { name: "Change the font", exact: true }).click();
  await expect(summary).toHaveText("Answer ready", { timeout: 20000 });
  expect(await changes.jsonValue()).toEqual(["Thinking", "Reading files", "Writing the answer", "Answer ready"]);
});
