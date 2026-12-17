import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const address = "/#/settings?category=appearance";
const storage = "/src/preferences.ts";

const saved = (page: Page) =>
  page.evaluate(async (path) => {
    const { STORAGE_KEY } = await import(/* @vite-ignore */ path);
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  }, storage);

function upload(page: Page, content: unknown) {
  const text = typeof content === "string" ? content : JSON.stringify(content);
  return page
    .locator(".style-editor input[type=file]")
    .setInputFiles({ name: "styles.json", mimeType: "application/json", buffer: Buffer.from(text) });
}

async function exported(page: Page, label: string) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator(".style-editor").getByRole("button", { name: label }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("component-styles.json");
  return JSON.parse(await readFile(await download.path(), "utf8"));
}

test("export writes the shared vocabulary and React's own settings, and imports back unchanged", async ({ page }) => {
  await page.goto(address);
  const editor = page.locator(".style-editor");
  const target = editor.getByRole("combobox", { name: "Component", exact: true });
  const value = editor.getByRole("combobox", { name: "Value", exact: true });
  await value.selectOption("0");
  await target.selectOption("global");
  await value.selectOption("12");
  const file = await exported(page, "Export styles");
  expect(file).toEqual({
    format: "component-styles",
    version: 1,
    styles: { global: { radius: 12 }, components: { button: { radius: 0 } } },
    stack: { name: "react", settings: { lightTheme: null, darkTheme: null } },
  });
  await editor.getByRole("button", { name: "Cancel" }).click();
  await upload(page, file);
  await expect(editor.getByRole("status").filter({ hasText: "File loaded" })).toBeVisible();
  await editor.getByRole("button", { name: "Apply styles" }).click();
  await expect.poll(async () => (await saved(page)).componentStyles).toEqual(file.styles);
});

test("a file from another stack previews its common values and names the settings it leaves out", async ({ page }) => {
  await page.goto(address);
  const editor = page.locator(".style-editor");
  await upload(page, {
    format: "component-styles",
    version: 1,
    styles: { global: { radius: 10 }, components: { card: { gap: 12, secondaryRole: "text" } } },
    stack: { name: "vue", settings: { folderIcons: "outline", fileIcons: "filled" } },
  });
  const report = editor.locator(".style-editor__report");
  await expect(report).toContainText("Settings only for vue, not applied here: folderIcons, fileIcons.");
  await expect(editor.locator("[data-state=normal]")).toHaveCSS("border-radius", "10px");
  expect((await saved(page)).componentStyles ?? {}).toEqual({});
  await editor.getByRole("button", { name: "Apply styles" }).click();
  await expect
    .poll(async () => (await saved(page)).componentStyles)
    .toEqual({ global: { radius: 10 }, components: { card: { gap: 12, secondaryRole: "text" } } });
  await expect(report).toHaveCount(0);
});

test("values outside the vocabulary are dropped one by one and listed", async ({ page }) => {
  await page.goto(address);
  const editor = page.locator(".style-editor");
  await upload(page, {
    format: "component-styles",
    version: 1,
    theme: "dark",
    styles: {
      global: { radius: "calc(100% - 1px)", shadow: "low" },
      components: {
        button: { radius: 99, palette: "neon", gap: 4, color: "red" },
        slider: { radius: 4 },
      },
    },
    stack: { name: "react", settings: { lightTheme: "../../theme", darkTheme: "catppuccin-latte" } },
  });
  const report = editor.locator(".style-editor__report");
  await expect(report).toContainText("7 values ignored, unknown or out of range:");
  for (const path of [
    "theme",
    "styles.global.radius",
    "styles.components.button.radius",
    "styles.components.button.palette",
    "styles.components.button.color",
    "styles.components.slider",
    "stack.settings.lightTheme",
  ])
    await expect(report.locator("li code").getByText(path, { exact: true })).toHaveCount(1);
  await expect(report).toContainText("Also applies this app's own settings: dark theme.");
  await editor.getByRole("button", { name: "Apply styles" }).click();
  await expect
    .poll(() => saved(page))
    .toMatchObject({
      componentStyles: { global: { shadow: "low" }, components: { button: { gap: 4 } } },
      lightTheme: null,
      darkTheme: "catppuccin-latte",
    });
});

test("a refused file leaves the draft and the preferences as they were", async ({ page }) => {
  await page.goto(address);
  await page.evaluate(async (path) => {
    const { STORAGE_KEY } = await import(/* @vite-ignore */ path);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ componentStyles: { global: { radius: 12 } } }));
  }, storage);
  await page.reload();
  const editor = page.locator(".style-editor");
  const value = editor.getByRole("combobox", { name: "Value", exact: true });
  await value.selectOption("5");
  const before = await saved(page);
  const alert = editor.getByRole("alert");
  for (const [content, message] of [
    ["{ not json", "not valid JSON"],
    [{ format: "theme", version: 1, styles: { global: { radius: 2 } } }, "does not hold component styles"],
    [
      { format: "component-styles", version: 1, styles: { global: { radius: 2, palette: "url(evil.png)" } } },
      "holds code or a link",
    ],
    [{ format: "component-styles", version: "1", styles: {} }, "does not hold component styles"],
    [
      {
        format: "component-styles",
        version: 1,
        styles: { components: { card: { gap: 4 } } },
        note: "<script>alert(1)</script>",
      },
      "holds code or a link",
    ],
    [{ format: "component-styles", version: 1 }, "does not hold component styles"],
    [
      { format: "component-styles", version: 1, styles: { global: { shadow: "javascript:alert(1)" } } },
      "holds code or a link",
    ],
    [{ format: "component-styles", version: 1, styles: 42 }, "does not hold component styles"],
    [
      {
        format: "component-styles",
        version: 1,
        styles: { components: { button: { radius: 4, palette: "@import 'a.css'" } } },
      },
      "holds code or a link",
    ],
    [{ format: "component-styles", version: 1, styles: [] }, "does not hold component styles"],
    [
      { format: "component-styles", version: 1, styles: { global: { radius: "expression(alert(1))" } } },
      "holds code or a link",
    ],
    [{ format: "component-styles", version: 1, styles: { global: "radius" } }, "does not hold component styles"],
    [
      {
        format: "component-styles",
        version: 1,
        styles: { global: { radius: 4 } },
        stack: { name: "x", settings: { theme: "http://example.com/t" } },
      },
      "holds code or a link",
    ],
    [{ format: "component-styles", version: 1, styles: { components: [] } }, "does not hold component styles"],
    [
      {
        format: "component-styles",
        version: 1,
        styles: { components: { card: { gap: 2 } }, "https://example.com": {} },
      },
      "holds code or a link",
    ],
    [
      { format: "component-styles", version: 1, styles: { components: { button: "accent" } } },
      "does not hold component styles",
    ],
    [
      { format: "component-styles", version: 1, styles: { global: { palette: "//example.com/a" } } },
      "holds code or a link",
    ],
    [{ format: "component-styles", version: 1, styles: {}, stack: "react" }, "does not hold component styles"],
    [
      { format: "component-styles", version: 1, styles: { global: { borderRole: "data:text/css,a" } } },
      "holds code or a link",
    ],
    [{ format: "component-styles", version: 2, styles: { global: { radius: 2 } } }, "newer version"],
    [
      { format: "component-styles", version: 1, styles: { global: { shadow: "https://example.com" } } },
      "holds code or a link",
    ],
    [
      '{"format":"component-styles","version":1,"styles":{},"x":' + "[".repeat(5000) + "]".repeat(5000) + "}",
      "does not hold component styles",
    ],
    [
      { format: "component-styles", version: 1, styles: { global: { radius: 4 } }, script: "alert(1)" },
      "holds code or a link",
    ],
    [
      { format: "component-styles", version: 1, styles: { components: { card: { gap: { a: { b: 1 } } } } } },
      "does not hold component styles",
    ],
    [
      { format: "component-styles", version: 1, styles: { global: { palette: "file:///etc/passwd" } } },
      "holds code or a link",
    ],
    ["[1,", "not valid JSON"],
    [
      { format: "component-styles", version: 1, styles: { components: { button: { radius: 4, onclick: "x" } } } },
      "holds code or a link",
    ],
    [JSON.stringify({ format: "component-styles", version: 1, padding: "x".repeat(70_000) }), "larger than 64 KB"],
  ] as const) {
    await upload(page, content);
    await expect(alert).toContainText(message);
    await expect(alert).toContainText("Nothing was changed.");
    await expect(value).toHaveValue("5");
  }
  expect(await saved(page)).toEqual(before);
  await editor.getByRole("button", { name: "Cancel" }).click();
  await expect(editor.locator("[data-state=normal]")).toHaveCSS("border-radius", "12px");
});

test.describe("French appearance", () => {
  test.use({ locale: "fr-FR" });
  test("the exchange speaks French", async ({ page }) => {
    await page.goto(address);
    const editor = page.locator(".style-editor");
    const file = await exported(page, "Exporter les styles");
    expect(file.format).toBe("component-styles");
    await expect(editor.getByRole("button", { name: "Importer des styles…" })).toBeVisible();
    await upload(page, "[]");
    await expect(editor.getByRole("alert")).toHaveText(
      "Ce fichier ne contient pas de styles de composants. Rien n'a été modifié.",
    );
    await upload(page, {
      format: "component-styles",
      version: 1,
      styles: { components: { button: { radius: 40 } } },
      stack: { settings: { accent: "x" } },
    });
    const report = editor.locator(".style-editor__report");
    await expect(report).toContainText("1 valeur ignorée, inconnue ou hors limites :");
    await expect(report).toContainText("Réglages réservés à une autre application, non appliqués ici : accent.");
  });
});
