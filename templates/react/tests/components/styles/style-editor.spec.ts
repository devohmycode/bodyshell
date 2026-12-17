import { expect, test } from "@playwright/test";

const address = "/#/settings?category=appearance";
const storage = "/src/preferences.ts";

test("settings remain usable when the browser refuses writes", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Unavailable", "QuotaExceededError");
    };
  });
  await page.goto(address);
  const editor = page.locator(".style-editor");
  await editor.getByRole("combobox", { name: "Value", exact: true }).selectOption("9");
  await editor.getByRole("button", { name: "Apply styles" }).click();
  await expect(editor.locator("[data-state=normal]")).toHaveCSS("border-radius", "9px");
  await expect(page.locator("style[data-component-styles]")).toHaveCount(1);
  await page.reload();
  await expect(editor.getByRole("combobox", { name: "Value", exact: true })).toHaveValue("");
});

test("style drafts stay local until saved and reset at each level", async ({ page }) => {
  await page.goto(address);
  const editor = page.locator(".style-editor");
  const target = editor.getByRole("combobox", { name: "Component", exact: true });
  const property = editor.getByRole("combobox", { name: "Property", exact: true });
  const value = editor.getByRole("combobox", { name: "Value", exact: true });
  const apply = editor.getByRole("button", { name: "Apply styles" });
  const saved = () =>
    page.evaluate(async (path) => {
      const { STORAGE_KEY } = await import(/* @vite-ignore */ path);
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}").componentStyles ?? {};
    }, storage);
  const sample = editor.locator("[data-state=normal]");
  await expect(editor.locator("figure")).toHaveCount(5);
  await value.selectOption("16");
  await expect(sample).toHaveCSS("border-radius", "16px");
  expect(await saved()).toEqual({});
  await editor.getByRole("button", { name: "Cancel" }).click();
  await expect(value).toHaveValue("");
  await target.selectOption("global");
  await value.selectOption("8");
  await target.selectOption("button");
  await value.selectOption("0");
  await property.selectOption("palette");
  await value.selectOption("accent");
  await target.selectOption("card");
  await property.selectOption("radius");
  await value.selectOption("21");
  await apply.click();
  await expect
    .poll(saved)
    .toEqual({ global: { radius: 8 }, components: { button: { radius: 0, palette: "accent" }, card: { radius: 21 } } });
  await page.reload();
  await expect(value).toHaveValue("0");
  await expect(sample).toHaveCSS("border-radius", "0px");
  await editor.getByRole("button", { name: "Reset property" }).click();
  await expect(sample).toHaveCSS("border-radius", "8px");
  await apply.click();
  await expect
    .poll(saved)
    .toEqual({ global: { radius: 8 }, components: { button: { palette: "accent" }, card: { radius: 21 } } });
  await editor.getByRole("button", { name: "Reset component" }).click();
  await apply.click();
  await expect.poll(saved).toEqual({ global: { radius: 8 }, components: { card: { radius: 21 } } });
  await editor.getByRole("button", { name: "Reset theme styles" }).click();
  await apply.click();
  await expect.poll(saved).toEqual({});
});

test.describe("French appearance", () => {
  test.use({ locale: "fr-FR" });
  test("the saved theme precedes mounting, foreign project keys are ignored and Escape discards edits", async ({
    page,
  }) => {
    await page.goto(address);
    await page.evaluate(async (path) => {
      const { STORAGE_KEY } = await import(/* @vite-ignore */ path);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: "dark", componentStyles: { global: { radius: 12 } } }));
      localStorage.setItem(
        "different-project.preferences",
        JSON.stringify({ componentStyles: { global: { radius: 30 } } }),
      );
    }, storage);
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (document.querySelector("#root > *")) {
          document.documentElement.dataset["firstMode"] = document.documentElement.classList.contains("dark")
            ? "dark"
            : "light";
          observer.disconnect();
        }
      });
      observer.observe(document, { subtree: true, childList: true });
    });
    await page.reload();
    const editor = page.locator(".style-editor");
    await expect(page.locator("html")).toHaveAttribute("data-first-mode", "dark");
    await expect(editor.locator("[data-state=normal]")).toHaveCSS("border-radius", "12px");
    const value = editor.getByRole("combobox", { name: "Valeur", exact: true });
    await value.selectOption("6");
    await expect(editor.locator("[data-state=focused]")).toHaveCSS("border-radius", "6px");
    await value.press("Escape");
    await expect(editor.locator("[data-state=hover]")).toHaveCSS("border-radius", "12px");
    await expect(editor.getByRole("button", { name: "Appliquer les styles" })).toBeDisabled();
  });
});
