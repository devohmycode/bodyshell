// The three ways to run a command, menu, palette and shortcut, on a catalogue of a thousand commands
// (command-parity/dataset.ts, shown by command-parity/main.tsx): they offer the same commands, allow the same
// ones for the same selection and run the same action. Cancelling a menu or the palette gives the focus back,
// and the palette's search keeps to a time budget. Without the agents module, its commands and their
// shortcuts are gone from every surface.
import { expect, type Page, test } from "@playwright/test";

import { searchCommands } from "../../src/components/ui/lib/commands.ts";
import {
  allows,
  type CommandRun,
  type CommandSpec,
  commandSpecs,
  PANELS,
  type ParityRecords,
  rowId,
  scopes,
  scopeTitle,
} from "./command-parity/dataset.ts";

// The modules the project kept: the generator removes the block of a module left out.
const modules = new Set<string>(["core"]);
// @bodyshell:if agents
modules.add("agents");
// @bodyshell:end

const specs = commandSpecs();
const kept = specs.filter((spec) => modules.has(spec.module));
const removed = specs.filter((spec) => !modules.has(spec.module));
const inScope = (list: readonly CommandSpec[], scope: string) => list.filter((spec) => spec.scope === scope);
const labelsOf = (list: readonly { readonly label: string }[]) => list.map((spec) => spec.label);
const panels = Array.from({ length: PANELS }, (_, panel) => panel);

/**
 * The palette's budget, measured in the page from a key's event to the first animation frame after the list
 * changed: a key that narrows a search shows its results among the thousand commands within 100 ms. The first
 * key of a search replaces the whole grouped list with the ranked one and gets 250 ms.
 */
const SEARCH_BUDGET_MS = 100;
const FIRST_KEY_BUDGET_MS = 250;

const records = (page: Page) => page.evaluate(() => (window as unknown as { parity: ParityRecords }).parity);
const forget = (page: Page) =>
  page.evaluate(() => {
    const { parity } = window as unknown as { parity: ParityRecords };
    parity.runs.length = 0;
    parity.keys.length = 0;
  });

const panel = (page: Page, index: number) =>
  page.locator("main").getByRole("group", { name: scopeTitle(scopes[index]!), exact: true });
const row = (page: Page, index: number, number: number) =>
  panel(page, index).getByRole("button", { name: rowId(index, number), exact: true });
const palette = (page: Page) => page.locator('[data-slot="command-palette"]');
const openButton = (page: Page) => page.getByRole("button", { name: "Open the palette", exact: true });
const workspaceButton = (page: Page) => page.getByRole("button", { name: "Workspace actions", exact: true });

interface Entry {
  readonly label: string;
  readonly disabled: boolean;
}

// The label is an entry's first span; its shortcut comes after.
async function entries(page: Page, selector: string, role: string): Promise<Entry[]> {
  return page
    .locator(selector)
    .getByRole(role as "option")
    .evaluateAll((items) =>
      items.map((item) => ({
        label: item.querySelector("span")?.textContent ?? "",
        disabled: item.getAttribute("aria-disabled") === "true",
      })),
    );
}

async function openPalette(page: Page) {
  await openButton(page).click();
  await expect(palette(page)).toBeVisible();
  await expect(palette(page).getByRole("option").first()).toBeVisible();
  return entries(page, '[data-slot="command-palette"]', "option");
}

async function closeWithEscape(page: Page, surface: string) {
  await page.keyboard.press("Escape");
  await expect(page.locator(surface)).toHaveCount(0);
}

async function menuOf(page: Page, index: number) {
  const scope = scopes[index]!;
  const selected = panel(page, index).locator('[aria-pressed="true"]').first();
  await selected.click({ button: "right" });
  const menu = page.getByRole("menu", { name: scopeTitle(scope), exact: true });
  await expect(menu).toBeVisible();
  const found = await entries(page, '[data-slot="context-menu-content"]', "menuitem");
  await closeWithEscape(page, '[data-slot="context-menu-content"]');
  return found;
}

async function dropdownOf(page: Page) {
  await workspaceButton(page).click();
  await expect(page.getByRole("menu", { name: "Workspace", exact: true })).toBeVisible();
  const found = await entries(page, '[data-slot="dropdown-menu-content"]', "menuitem");
  await closeWithEscape(page, '[data-slot="dropdown-menu-content"]');
  return found;
}

// Presses the shortcuts of a scope's commands with the focus where they answer: on a row of a panel, or on a
// button outside the panels for the workspace.
async function pressShortcuts(page: Page, scope: string, list: readonly CommandSpec[]) {
  const index = scopes.indexOf(scope);
  await (index < PANELS ? row(page, index, 0) : openButton(page)).focus();
  for (const spec of inScope(list, scope)) {
    if (spec.shortcut) await page.keyboard.press(spec.shortcut.join("+"));
  }
}

// Sets each panel's selection to its first `sizes[panel]` rows. Every panel starts with its first row.
async function selectRows(page: Page, sizes: readonly number[]) {
  for (const index of panels) {
    for (let number = 1; number < (sizes[index] ?? 1); number++) await row(page, index, number).click();
    await expect(panel(page, index).locator('[aria-pressed="true"]')).toHaveCount(sizes[index] ?? 1);
  }
}

const rowsOf = (sizes: readonly number[], scope: string) => {
  const index = scopes.indexOf(scope);
  const of = (panel: number) => Array.from({ length: sizes[panel] ?? 1 }, (_, number) => rowId(panel, number));
  return index < PANELS ? of(index) : panels.flatMap(of);
};

// Hundreds of key presses and a dozen menus a test: more than the usual 30 s on a busy machine.
test.describe.configure({ timeout: 90_000 });

test.beforeEach(async ({ page }) => {
  await page.goto("/tests/components/command-parity/index.html");
  await expect(row(page, 0, 0)).toHaveAttribute("aria-pressed", "true");
});

test("every surface offers the commands of the kept modules, and nothing of a removed one", async ({ page }) => {
  expect(kept.length + removed.length).toBe(1000);
  const shown = await openPalette(page);
  expect(labelsOf(shown)).toEqual(labelsOf(kept));
  // A search finds what the catalogue's own ranking finds, a removed command never.
  const search = palette(page).getByRole("combobox");
  for (const query of ["ask the agent", "assistant", removed[0]?.label ?? specs.at(-1)!.label]) {
    await search.fill(query);
    const expected = labelsOf(searchCommands(kept, query));
    await expect(palette(page).getByRole("option")).toHaveCount(expected.length);
    expect(labelsOf(await entries(page, '[data-slot="command-palette"]', "option"))).toEqual(expected);
  }
  await closeWithEscape(page, '[data-slot="command-palette"]');

  for (const index of panels)
    expect(labelsOf(await menuOf(page, index))).toEqual(labelsOf(inScope(kept, scopes[index]!)));
  expect(labelsOf(await dropdownOf(page))).toEqual(labelsOf(inScope(kept, "workspace")));

  // The shortcut of a kept command is taken; that of a removed one goes by, and runs nothing.
  await forget(page);
  for (const scope of scopes) await pressShortcuts(page, scope, specs);
  const pressed = specs.filter((spec) => spec.shortcut !== undefined);
  const { keys, runs } = await records(page);
  expect(keys).toEqual(pressed.map((spec) => ({ keys: spec.shortcut!.join("+"), taken: modules.has(spec.module) })));
  const sizes = panels.map(() => 1);
  const ran = pressed.filter((spec) => modules.has(spec.module) && allows(spec.rule, rowsOf(sizes, spec.scope).length));
  expect(runs).toEqual(ran.map((spec) => ({ id: spec.id, surface: "shortcut", rows: rowsOf(sizes, spec.scope) })));
  if (removed.length > 0) expect(runs.some((run) => removed.some((spec) => spec.id === run.id))).toBe(false);
});

test("the same selection allows the same commands and runs the same action everywhere", async ({ page }) => {
  // One, two or three rows selected, panel after panel: every rule meets both outcomes.
  const sizes = panels.map((index) => (index % 3) + 1);
  await selectRows(page, sizes);
  const allowed = (spec: CommandSpec) => allows(spec.rule, rowsOf(sizes, spec.scope).length);
  const expected = (list: readonly CommandSpec[]) =>
    list.map((spec) => ({ label: spec.label, disabled: !allowed(spec) }));

  const shown = await openPalette(page);
  await closeWithEscape(page, '[data-slot="command-palette"]');
  expect(shown).toEqual(expected(kept));
  for (const index of panels) expect(await menuOf(page, index)).toEqual(expected(inScope(kept, scopes[index]!)));
  expect(await dropdownOf(page)).toEqual(expected(inScope(kept, "workspace")));

  // A shortcut runs its command when the menus and the palette allow it, on the same rows.
  await forget(page);
  for (const scope of scopes) await pressShortcuts(page, scope, kept);
  const withKeys = kept.filter((spec) => spec.shortcut !== undefined);
  const run = (spec: CommandSpec, surface: CommandRun["surface"]): CommandRun => ({
    id: spec.id,
    surface,
    rows: rowsOf(sizes, spec.scope),
  });
  expect((await records(page)).runs).toEqual(withKeys.filter(allowed).map((spec) => run(spec, "shortcut")));

  // In each scope, a command allowed now runs the same action from its menu and from the palette.
  for (const scope of scopes) {
    const spec = inScope(kept, scope).find((candidate) => candidate.rule !== "always" && allowed(candidate))!;
    await forget(page);
    const index = scopes.indexOf(scope);
    const menu = page.locator(`[data-slot="${index < PANELS ? "context" : "dropdown"}-menu-content"]`);
    if (index < PANELS) await panel(page, index).locator('[aria-pressed="true"]').first().click({ button: "right" });
    else await workspaceButton(page).click();
    await menu.getByRole("menuitem", { name: spec.label }).click();
    // The menu gives the focus back once it has faded out: the palette opens after that.
    await expect(menu).toHaveCount(0);
    await openButton(page).click();
    await palette(page).getByRole("combobox").fill(spec.label);
    await page.keyboard.press("Enter");
    await expect(palette(page)).toHaveCount(0);
    expect((await records(page)).runs).toEqual([
      run(spec, index < PANELS ? "context" : "dropdown"),
      run(spec, "palette"),
    ]);
  }
});

test("cancelling a menu or the palette gives the focus back to what opened it", async ({ page }) => {
  // A right click on a row outside the selection, then the keyboard's own way to open the menu.
  const beta = row(page, 1, 1);
  await beta.click({ button: "right" });
  await expect(page.getByRole("menu", { name: "Beta", exact: true })).toBeVisible();
  await closeWithEscape(page, '[data-slot="context-menu-content"]');
  await expect(beta).toBeFocused();
  await expect(beta).toHaveAttribute("aria-pressed", "true");
  const alpha = row(page, 0, 0);
  await alpha.focus();
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menu", { name: "Alpha", exact: true })).toBeVisible();
  await closeWithEscape(page, '[data-slot="context-menu-content"]');
  await expect(alpha).toBeFocused();

  // The palette, from its shortcut on a row, then from its button.
  const gamma = row(page, 2, 0);
  await gamma.focus();
  await page.keyboard.press("Control+k");
  await expect(palette(page).getByRole("combobox")).toBeFocused();
  await closeWithEscape(page, '[data-slot="command-palette"]');
  await expect(gamma).toBeFocused();
  await openButton(page).click();
  await expect(palette(page).getByRole("combobox")).toBeFocused();
  await closeWithEscape(page, '[data-slot="command-palette"]');
  await expect(openButton(page)).toBeFocused();

  await workspaceButton(page).click();
  await expect(page.getByRole("menu", { name: "Workspace", exact: true })).toBeVisible();
  await closeWithEscape(page, '[data-slot="dropdown-menu-content"]');
  await expect(workspaceButton(page)).toBeFocused();
  expect((await records(page)).runs).toEqual([]);
});

test("the palette's search keeps to its time budget on the whole catalogue", async ({ page }, info) => {
  await openPalette(page);
  const search = palette(page).getByRole("combobox");
  // From the key's event to the first frame after the list changed.
  await page.evaluate(() => {
    const field = document.querySelector('[data-slot="command-palette"] [role="combobox"]')!;
    const list = document.querySelector('[data-slot="command-palette"] [role="listbox"]')!;
    const timing = { start: 0, frame: 0 };
    Object.assign(window, { searchTiming: timing });
    field.addEventListener(
      "keydown",
      (event) => {
        timing.start = event.timeStamp;
        timing.frame = 0;
      },
      { capture: true },
    );
    // The clock read in the frame: a frame's own time can come before the key that changed it.
    new MutationObserver(() => requestAnimationFrame(() => (timing.frame = performance.now()))).observe(list, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  // Each search is typed three times and each key keeps its best time: tests running alongside on the same
  // machine slow some keys down, which says nothing of the palette.
  const best = new Map<string, number>();
  for (let round = 0; round < 3; round++) {
    for (const query of ["export the notes", "arhcive", "ask the agent", "zzz"]) {
      await search.fill("");
      await expect(palette(page).getByRole("option")).toHaveCount(kept.length);
      let before = labelsOf(kept);
      for (let end = 1; end <= query.length; end++) {
        const typed = query.slice(0, end);
        await page.keyboard.type(typed.at(-1)!);
        const expected = labelsOf(searchCommands(kept, typed));
        const options = palette(page).getByRole("option");
        await expect(options).toHaveCount(expected.length);
        if (expected.length > 0) await expect(options.first()).toContainText(expected[0]!);
        // A key that leaves the results as they were has nothing to draw.
        const same = JSON.stringify(expected) === JSON.stringify(before);
        before = expected;
        if (same) continue;
        // The frame after the last change: one more frame passes with nothing left to change.
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const { start, frame } = await page.evaluate(
          () => (window as unknown as { searchTiming: { start: number; frame: number } }).searchTiming,
        );
        expect(frame, `the results of "${typed}" changed`).toBeGreaterThan(start);
        best.set(typed, Math.min(best.get(typed) ?? Infinity, frame - start));
      }
    }
  }
  // The first key of a search, a single letter, replaces the grouped list.
  const times = [...best];
  const slowest = (first: boolean) =>
    Math.max(...times.filter(([typed]) => (typed.length === 1) === first).map(([, time]) => time));
  const summary = `first keys up to ${slowest(true).toFixed(0)} ms, others up to ${slowest(false).toFixed(0)} ms (${times.map(([typed, time]) => `"${typed}" ${time.toFixed(0)}`).join(", ")} ms)`;
  info.annotations.push({ type: "search time", description: summary });
  console.log(`Palette search on ${kept.length} commands: ${summary}`);
  expect(slowest(true), summary).toBeLessThanOrEqual(FIRST_KEY_BUDGET_MS);
  expect(slowest(false), summary).toBeLessThanOrEqual(SEARCH_BUDGET_MS);
});
