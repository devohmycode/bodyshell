import { expect, type Page, test } from "@playwright/test";

const surfaces = ["context", "palette"] as const;
for (const surface of surfaces) {
  test("Rename runs from the " + surface, async ({ page }) => {
    await page.goto("/#/components?family=interface");
    if (surface === "palette") {
      await page.getByRole("button", { name: "Open the command palette", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Command palette", exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText("Delete", { exact: true })).toHaveCount(0);
      await dialog.getByRole("combobox").fill("rename");
      await dialog.getByText("Rename", { exact: true }).click();
      await expect(dialog).toBeHidden();
    } else {
      await page.getByText("Right-click here, or press and hold", { exact: true }).click({ button: "right" });
      const menu = page.getByRole("menu");
      await expect(menu.getByText("Pin", { exact: true })).toBeDisabled();
      await menu.getByRole("menuitem", { name: /^Rename/ }).click();
      await expect(menu).toBeHidden();
    }
    await expect(page.locator('[data-slot="toast-host"]').getByText("Renamed", { exact: true })).toBeVisible();
  });
}

// The favourites and history are kept under the app's own key, whatever the project is called.
const remembered = (page: Page) =>
  page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.endsWith(".commands"));
    return key === undefined ? undefined : (JSON.parse(localStorage.getItem(key) ?? "null") as unknown);
  });

async function openPalette(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
  const dialog = page.locator('[data-slot="command-palette"]');
  await expect(dialog).toBeVisible();
  return dialog;
}

test("the palette ranks, filters and remembers commands", async ({ page }) => {
  await page.goto("/#/components?family=interface");
  let dialog = await openPalette(page, "Open the command palette");
  const search = dialog.getByRole("combobox");
  const options = dialog.getByRole("option");
  await expect(dialog.getByText("Recent", { exact: true })).toHaveCount(0);
  await expect(dialog.getByText("Favourites", { exact: true })).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Clear the history" })).toBeDisabled();

  // The exact label first, then the one it begins, with or without a typing mistake.
  for (const query of ["rename", "RENAME", "renmae"]) {
    await search.fill(query);
    await expect(options).toHaveText([/^Rename(?! the)/, /^Rename the workspace/]);
  }
  await search.fill("zzz");
  await expect(options).toHaveCount(0);
  await expect(dialog.getByText("No command matches.", { exact: true })).toBeVisible();

  // Filters narrow the list to one scope.
  await search.fill("");
  await dialog.getByRole("button", { name: "App", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "App", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(options).toHaveText([/^Settings/, /^Rename the workspace/]);
  await dialog.getByRole("button", { name: "All", exact: true }).click();
  await expect(options).toHaveCount(5);

  // A favourite comes first, then the history, newest first.
  await search.fill("settings");
  await dialog.getByRole("button", { name: "Add “Settings” to favourites" }).click();
  await expect(dialog.getByRole("button", { name: "Remove “Settings” from favourites" })).toBeVisible();
  await search.fill("new file");
  await search.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page.locator('[data-slot="toast-host"]').getByText("Ran New file", { exact: true })).toBeVisible();
  dialog = await openPalette(page, "Open the command palette");
  await expect(dialog.getByRole("group", { name: "Favourites" }).getByRole("option")).toHaveText([/^Settings/]);
  await expect(dialog.getByRole("group", { name: "Recent" }).getByRole("option")).toHaveText([/^New file/]);
  await expect(options.first()).toContainText("favourite");
  expect(await remembered(page)).toEqual({ favourites: ["settings"], recent: ["new-file"] });

  // Clearing the history keeps the favourites, also after a reload.
  await dialog.getByRole("button", { name: "Clear the history" }).click();
  await expect(dialog.getByRole("group", { name: "Recent" })).toHaveCount(0);
  await expect(dialog.getByRole("combobox")).toBeFocused();
  await page.reload();
  dialog = await openPalette(page, "Open the command palette");
  await expect(dialog.getByRole("group", { name: "Favourites" }).getByRole("option")).toHaveText([/^Settings/]);
  expect(await remembered(page)).toEqual({ favourites: ["settings"], recent: [] });
});

test("the palette forgets IDs the app no longer offers", async ({ page }) => {
  await page.goto("/#/components?family=interface");
  let dialog = await openPalette(page, "Open the command palette");
  await dialog.getByRole("combobox").fill("new file");
  await dialog.getByRole("combobox").press("Enter");
  // As if a module had been removed since these were saved.
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.endsWith(".commands"))!;
    localStorage.setItem(key, JSON.stringify({ favourites: ["gone", "settings"], recent: ["old", "new-file"] }));
  });
  await page.reload();
  dialog = await openPalette(page, "Open the command palette");
  await expect(dialog.getByRole("group", { name: "Favourites" }).getByRole("option")).toHaveText([/^Settings/]);
  await expect(dialog.getByRole("group", { name: "Recent" }).getByRole("option")).toHaveText([/^New file/]);
  await dialog.getByRole("combobox").fill("copy");
  await dialog.getByRole("combobox").press("Enter");
  expect(await remembered(page)).toEqual({ favourites: ["settings"], recent: ["copy-path", "new-file"] });
});

test.describe("in French", () => {
  test.use({ locale: "fr-FR" });

  test("the palette ignores accents and small mistakes", async ({ page }) => {
    await page.goto("/#/components?family=interface");
    const dialog = await openPalette(page, "Ouvrir la palette de commandes");
    const search = dialog.getByRole("combobox");
    const options = dialog.getByRole("option");
    await expect(dialog.getByText("Récentes", { exact: true })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Effacer l’historique" })).toBeDisabled();
    for (const query of ["parametres", "PARAMÈTRES", "parametrs"]) {
      await search.fill(query);
      await expect(options).toHaveText([/^Paramètres/]);
    }
    for (const query of ["renommer", "renomer"]) {
      await search.fill(query);
      await expect(options).toHaveText([/^Renommer(?! l)/, /^Renommer l'espace de travail/]);
    }
    await search.fill("presse papiers");
    await expect(options).toHaveText([/^Copier le chemin/]);
    await search.fill("aucune");
    await expect(dialog.getByText("Aucune commande ne correspond.", { exact: true })).toBeVisible();
    await search.fill("parametres");
    await dialog.getByRole("button", { name: "Ajouter « Paramètres » aux favoris" }).click();
    await search.fill("");
    await expect(dialog.getByRole("group", { name: "Favoris" }).getByRole("option")).toHaveText([/^Paramètres/]);
  });

  test("shortcuts use the French names of keys", async ({ page }) => {
    await page.goto("/#/components?family=interface");
    await expect(
      page
        .locator("kbd")
        .filter({ hasText: /^Ctrl$/ })
        .first(),
    ).toBeVisible();
    await page.getByText("Clic droit ici, ou appui long", { exact: true }).click({ button: "right" });
    await expect(page.getByRole("menuitem", { name: /^Supprimer/ })).toContainText("Suppr");
  });
});

// Nothing must happen: a short wait gives a wrong action the time to show.
const settle = (page: Page) => page.waitForTimeout(300);

test.describe("keyboard shortcuts", () => {
  test("the sidebar yields to text entry, composition and an open dialog", async ({ page }) => {
    await page.goto("/#/components?family=interface");
    const hide = page.getByRole("button", { name: "Hide the sidebar (Ctrl+B)" });
    const show = page.getByRole("button", { name: "Show the sidebar (Ctrl+B)" });
    await expect(hide).toBeVisible();
    const file = page.locator('[data-file-id="brief"]');
    await file.focus();
    await file.dispatchEvent("keydown", { key: "b", ctrlKey: true, isComposing: true });
    await expect(hide).toBeVisible();
    await page.keyboard.press("Control+k");
    const palette = page.locator('[data-slot="command-palette"]');
    await expect(palette).toBeVisible();
    await page.keyboard.press("Control+b");
    await page.keyboard.press("Escape");
    await expect(palette).toHaveCount(0);
    await expect(hide).toBeVisible();
    await page.evaluate(() => {
      const editor = document.createElement("div");
      editor.contentEditable = "true";
      document.body.append(editor);
      editor.focus();
    });
    await page.keyboard.press("Control+b");
    await expect(hide).toBeVisible();
    await file.focus();
    await page.keyboard.press("Control+b");
    await expect(show).toBeVisible();
    await page.keyboard.press("Control+b");
    await expect(hide).toBeVisible();
  });

  test("a key runs one action: the open dialog's, the focused files', the page's or the app's", async ({ page }) => {
    await page.goto("/#/components?family=interface");
    const host = page.locator('[data-slot="toast-host"]');
    const brief = page.locator('[data-file-id="brief"]');
    const notes = page.locator('[data-file-id="notes"]');
    const blur = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await expect(page.locator("kbd").filter({ hasText: /^(Ctrl|K)$/ })).toHaveText(["Ctrl", "K"]);

    // The open palette holds the keys: neither the files nor the app hear them, and Ctrl+K closes it.
    await page.keyboard.press("Control+k");
    const palette = page.locator('[data-slot="command-palette"]');
    await expect(palette).toBeVisible();
    await expect(palette.getByRole("option", { name: /^Settings/ })).toContainText("Ctrl,");
    await page.keyboard.press("Control+,");
    await page.keyboard.press("Delete");
    await settle(page);
    await expect(host.getByText("Ran Settings")).toHaveCount(0);
    await page.keyboard.press("Control+k");
    await expect(palette).toBeHidden();

    // With two files selected, Rename is refused, and F2 does not fall to the app's Rename the workspace.
    await notes.click();
    await brief.focus();
    await page.keyboard.press("F2");
    await settle(page);
    await expect(host.getByText(/^(Renamed|Ran Rename the workspace)$/)).toHaveCount(0);
    await notes.click();
    await brief.focus();
    await page.keyboard.press("F2");
    await expect(host.getByText("Renamed", { exact: true })).toHaveCount(1);

    // Away from the files F2 is the app's, which cannot rename now; Ctrl+, opens its settings.
    await blur();
    await page.keyboard.press("F2");
    await page.keyboard.press("Control+,");
    await expect(host.getByText("Ran Settings", { exact: true })).toHaveCount(1);
    await expect(host.getByText("Ran Rename the workspace")).toHaveCount(0);

    // Delete asks to confirm; in the confirmation, the files' keys are not heard.
    await brief.focus();
    await page.keyboard.press("Delete");
    const confirm = page.getByRole("dialog", { name: "Delete the selected files?" });
    await expect(confirm).toBeVisible();
    await page.keyboard.press("Delete");
    await page.keyboard.press("F2");
    await page.keyboard.press("Control+k");
    await settle(page);
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await expect(palette).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(confirm).toBeHidden();
    await expect(brief).toBeVisible();
  });

  test("an input method keeps its keys while it composes", async ({ page }) => {
    await page.goto("/#/components?family=interface");
    const host = page.locator('[data-slot="toast-host"]');
    const palette = page.locator('[data-slot="command-palette"]');
    // A key press during a composition, as Chromium sends it: isComposing, or the key code 229.
    const composing = (key: string, fields: { isComposing?: boolean; keyCode?: number; ctrlKey?: boolean }) =>
      page.evaluate(
        ([key, fields]) => {
          const target = document.activeElement ?? document.body;
          const init = { key, bubbles: true, cancelable: true, composed: true, ...fields };
          target.dispatchEvent(new KeyboardEvent("keydown", init));
        },
        [key, fields] as const,
      );
    await composing("k", { ctrlKey: true, isComposing: true });
    await composing("k", { ctrlKey: true, keyCode: 229 });
    await settle(page);
    await expect(palette).toHaveCount(0);

    await page.getByRole("button", { name: "Open the command palette", exact: true }).click();
    const search = palette.getByRole("combobox");
    await search.fill("new file");
    await search.dispatchEvent("compositionstart");
    for (const fields of [{ isComposing: true }, { keyCode: 229 }]) {
      await composing("Enter", fields);
      await composing("ArrowDown", fields);
      await composing("Escape", fields);
      await composing("k", { ...fields, ctrlKey: true });
    }
    await settle(page);
    await expect(palette).toBeVisible();
    await expect(host.getByText("Ran New file")).toHaveCount(0);
    await search.dispatchEvent("compositionend");
    await search.press("Enter");
    await expect(palette).toBeHidden();
    await expect(host.getByText("Ran New file", { exact: true })).toBeVisible();
  });

  test("fields keep the keys that edit text, and the host keeps its own", async ({ page }) => {
    await page.goto("/#/components?family=interface");
    // A page that binds keys a field also uses, with the real fields of a browser.
    await page.evaluate(async () => {
      const module = "/src/components/ui/lib/commands.ts";
      const { createCommandCatalog, createShortcutRouter } = (await import(
        /* @vite-ignore */ module
      )) as typeof import("../../src/components/ui/lib/commands.ts");
      const log: string[] = [];
      Object.assign(window, { shortcutLog: log });
      const ran = (id: string, shortcut: string[]) => ({
        id,
        scope: "probe",
        surfaces: [],
        group: "",
        label: id,
        shortcut,
        run: () => log.push(id),
      });
      const catalog = createCommandCatalog(
        [ran("delete", ["Del"]), ran("next", ["J"]), ran("send", ["Mod", "Enter"]), ran("reload", ["Mod", "R"])],
        { platform: "other" },
      );
      const router = createShortcutRouter({ platform: "other" });
      router.add(catalog.binding("page", "probe"));
      router.listen();
      const area = document.createElement("div");
      area.innerHTML =
        '<input id="probe-input"><textarea id="probe-text"></textarea><div id="probe-edit" contenteditable="true"></div><button id="probe-button">x</button>';
      // Above the app's own layout, which scrolls inside itself.
      area.style.cssText = "position: fixed; inset: 0 auto auto 0; z-index: 1000";
      document.body.append(area);
    });
    const log = () => page.evaluate(() => (window as unknown as { shortcutLog: string[] }).shortcutLog.join(" "));
    for (const field of ["#probe-input", "#probe-text", "#probe-edit"]) {
      await page.locator(field).focus();
      await page.keyboard.type("jj");
      await page.keyboard.press("Delete");
      await page.keyboard.press("Control+Enter");
    }
    expect(await log()).toBe("send send send");
    await expect(page.locator("#probe-input")).toHaveValue("jj");
    await page.locator("#probe-button").focus();
    await page.keyboard.press("j");
    await page.keyboard.press("Delete");
    // Ctrl+R reloads in a browser: the page leaves it alone.
    const consumed = await page.evaluate(() => {
      const event = new KeyboardEvent("keydown", { key: "r", ctrlKey: true, bubbles: true, cancelable: true });
      document.body.dispatchEvent(event);
      return event.defaultPrevented;
    });
    expect(consumed).toBe(false);
    expect(await log()).toBe("send send send next delete");
  });

  test.describe("on a Mac", () => {
    test.use({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
    });

    test("shortcuts show ⌘ and answer to it, not to Control", async ({ page }) => {
      await page.goto("/#/components?family=interface");
      await expect(page.locator("kbd").filter({ hasText: /^(⌘|K)$/ })).toHaveText(["⌘", "K"]);
      await page.keyboard.press("Control+k");
      await settle(page);
      const palette = page.locator('[data-slot="command-palette"]');
      await expect(palette).toHaveCount(0);
      await page.keyboard.press("Meta+k");
      await expect(palette).toBeVisible();
      await expect(palette.getByRole("option", { name: /^Settings/ })).toContainText("⌘,");
      await expect(palette.getByRole("option", { name: /^New file/ })).toContainText("⌥⌘N");
      await page.keyboard.press("Meta+k");
      await expect(palette).toBeHidden();
      await page.getByText("Right-click here, or press and hold", { exact: true }).click({ button: "right" });
      await expect(page.getByRole("menuitem", { name: /^Delete/ })).toContainText("⌦");
    });
  });
});
