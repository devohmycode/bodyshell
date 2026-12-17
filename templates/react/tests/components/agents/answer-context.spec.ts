import { expect, test } from "@playwright/test";

const agents = "/#/components?family=agents";

test("the proposed files change the estimate, not the cited answer", async ({ page }) => {
  await page.goto(agents);
  const panel = page.locator('[data-slot="answer-context"]');
  await expect(panel).toContainText("Atlas Mini");
  const measured = panel.locator("dd").last();
  const estimate = panel.getByRole("status");
  await expect(measured).toHaveText("1,138 tokens");
  await expect(estimate).toContainText("1,400 tokens");
  const cite = panel.getByRole("button", { name: "Source 2, layout.md, line 18" });
  await cite.focus();
  await cite.press("Enter");
  await expect(cite).toHaveAttribute("aria-expanded", "true");
  await expect(panel.getByRole("figure")).toContainText("layout.md#18");
  await expect(panel.getByRole("figure")).toContainText("Below 640 pixels");
  await panel.getByRole("button", { name: "Remove layout.md" }).click();
  await expect(estimate).toBeFocused();
  await expect(estimate).toContainText("1,240 tokens");
  await expect(measured).toHaveText("1,138 tokens");
  await expect(panel.getByRole("figure")).toContainText("layout.md#18");
  await panel.getByRole("button", { name: "Source 1, theme.md, line 7" }).click();
  await expect(cite).toHaveAttribute("aria-expanded", "false");
  await expect(panel.getByRole("figure")).toContainText("theme.md#7");
  await panel.getByRole("button", { name: "Remove theme.md" }).click();
  await expect(estimate).toContainText("920 tokens");
  await page.getByRole("button", { name: "Restore files", exact: true }).click();
  await expect(estimate).toContainText("1,400 tokens");
  await page.getByRole("button", { name: "Simulate missing usage" }).click();
  await expect(measured).toHaveText("Unavailable");
  await expect(estimate).toContainText("1,400 tokens");
  await page.getByRole("button", { name: "Show usage", exact: true }).click();
  await expect(measured).toHaveText("1,138 tokens");
});

test.describe("in French", () => {
  test.use({ locale: "fr-FR" });
  test("a citation opens the translated passage even without usage data", async ({ page }) => {
    await page.goto(agents);
    const panel = page.locator('[data-slot="answer-context"]');
    await page.getByRole("button", { name: "Simuler une mesure absente" }).click();
    await expect(panel.locator("dd").last()).toHaveText("Indisponible");
    await panel.getByRole("button", { name: "Source 1, theme.md, ligne 7" }).click();
    await expect(panel.getByRole("figure")).toContainText("Les cartes ont un rayon de huit pixels.");
  });
});
