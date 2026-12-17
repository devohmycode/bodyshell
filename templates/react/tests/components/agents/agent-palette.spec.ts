import { expect, test, type Page } from "@playwright/test";

const agents = "/#/components?family=agents";

async function open(page: Page) {
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Agent actions" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test("the palette opens a request without answering it, then leaves decided requests out", async ({ page }) => {
  await page.goto(agents);
  const request = page.locator("[data-agent-request]");
  await expect(request).toHaveAttribute("data-agent-request", "pending");
  const palette = await open(page);
  await expect(palette.getByRole("option", { name: "Compare replies" })).toHaveCount(0);
  await palette.getByRole("combobox").fill("run_command");
  await page.keyboard.press("Enter");
  await expect(request).toBeFocused();
  await expect(request.locator("[data-status=pending]")).toBeVisible();
  await request.getByRole("button", { name: /Deny/ }).click();
  await expect(request).toHaveAttribute("data-agent-request", "denied");
  await open(page);
  await expect(palette.getByRole("option", { name: /run_command/ })).toHaveCount(0);
});

test("actions open a tool, a cited line and an existing comparison", async ({ page }) => {
  await page.goto(agents);
  const button = page.getByRole("button", { name: /Agent actions/ });
  await button.click();
  await page.getByRole("option", { name: /search_web/ }).click();
  const call = page.locator("[data-agent-calls]").getByRole("button", { name: /search_web/ });
  await expect(call).toBeFocused();
  await expect(call).toHaveAttribute("aria-expanded", "true");
  const palette = await open(page);
  await palette.getByRole("option", { name: /layout.md/ }).click();
  const panel = page.locator("[data-slot=answer-context]");
  await expect(panel.getByRole("button", { name: /Source 2/ })).toBeFocused();
  await expect(panel.getByText("layout.md#18")).toBeVisible();
  const session = page.locator("[data-slot=reply-session]");
  await session.getByRole("button", { name: "Restore", exact: true }).click();
  await open(page);
  await palette.getByRole("option", { name: "Compare replies" }).click();
  await expect(session.getByRole("button", { name: "Compare replies" })).toBeFocused();
  await expect(session.locator("[data-branch]")).toHaveCount(2);
  await open(page);
  await palette.getByRole("option", { name: "Compare replies" }).click();
  await expect(session.getByRole("button", { name: "Compare replies" })).toBeFocused();
  await expect(session.locator("[data-branch]")).toHaveCount(2);
});

test.describe("French", () => {
  test.use({ locale: "fr-FR" });
  test("the contextual palette dismisses back to its trigger", async ({ page }) => {
    await page.goto(agents);
    const button = page.getByRole("button", { name: /Actions de l’agent/ });
    await button.click();
    await expect(page.getByRole("option", { name: /Consulter la demande/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
  });
});
