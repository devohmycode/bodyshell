// The 24 base components, as the Components page shows them: what each must
// do at the keyboard and with the mouse, what it tells assistive technology,
// and an accessibility audit of the whole page in the light and the dark
// theme. The same file in every web template: gallery.ts finds the samples.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

import {
  activeIndex,
  BASE_COMPONENTS,
  type BaseComponent,
  checkInteraction,
  type FieldSample,
  focusedIndex,
  holdsFocus,
  isTransparent,
  literally,
  lookOf,
  motionOf,
  number,
  pageLightness,
  rangeOf,
} from "./checks.ts";
import { gallery } from "./gallery.ts";

const samplesOf = (page: Page) => gallery.samples(page);

test.describe("interaction capabilities", () => {
  for (const component of ["dialog", "dropdown-menu"] as const) {
    test(component + " restores keyboard focus on repeated dismissal", async ({ page }) => {
      await open(page, component);
      const { trigger } = samplesOf(page)[component];
      const surface = page.getByRole(component === "dialog" ? "dialog" : "menu");
      await trigger.focus();
      for (let pass = 0; pass < 2; pass++) {
        await page.keyboard.press("Enter");
        await expect(surface).toBeVisible();
        await expect.poll(() => holdsFocus(surface)).toBe(true);
        const inside = await holdsFocus(surface);
        await page.keyboard.press("Escape");
        await expect(surface).toBeHidden();
        await expect.poll(() => holdsFocus(trigger)).toBe(true);
        checkInteraction({ kind: "focus", inside, restored: await holdsFocus(trigger) });
      }
    });
  }

  const command = gallery.command;
  if (command) {
    test("one Enter dispatches the selected command exactly once", async ({ page }) => {
      const sample = command(page);
      await page.goto(sample.address);
      await sample.trigger.click();
      await sample.search.fill(sample.query);
      await expect(sample.receipts).toHaveCount(0);
      await sample.search.press("Enter");
      await expect(sample.search).toBeHidden();
      await expect(sample.receipts.first()).toBeVisible();
      checkInteraction({ kind: "command", receipts: await sample.receipts.count() });
    });
  }

  const approval = gallery.approval;
  if (approval) {
    test("only the approved scope owns the result", async ({ page }) => {
      const sample = approval(page);
      await page.goto(sample.address);
      const check = async (expected: "pending" | "approved") => {
        await expect(sample.review).toHaveAttribute("data-status", expected);
        checkInteraction({
          kind: "approval",
          status: await sample.review.getAttribute("data-status"),
          expected,
          results: await sample.result.count(),
        });
      };
      await check("pending");
      const call = await sample.review.getAttribute("data-call-id");
      expect(call).toBeTruthy();
      await sample.accept.click();
      await expect(sample.result).toBeVisible();
      await check("approved");
      await sample.changeScope.click();
      await check("pending");
      expect(await sample.review.getAttribute("data-call-id")).not.toBe(call);
    });
  }
});

/** The options of a list or a menu that a select opens. */
const OPTIONS = "[role=option], [role=menuitemradio], [role=menuitem]";

/** The list or the menu a select has just opened. */
async function openedPopup(page: Page, trigger: Locator): Promise<Locator> {
  const controls = await trigger.getAttribute("aria-controls");
  if (controls) {
    const popup = page.locator(`[id="${controls}"]`);
    await expect(popup).toBeVisible();
    return popup;
  }
  const popup = page.getByRole("listbox").or(page.getByRole("menu")).filter({ visible: true }).last();
  await expect(popup).toBeVisible();
  await popup.evaluate((element) => element.setAttribute("data-opened-popup", ""));
  return page.locator("[data-opened-popup]");
}

/** Opens the part of the Components page that shows a component. */
async function open(page: Page, component: BaseComponent): Promise<void> {
  await page.goto(gallery.address(component));
  await gallery.ready(page);
}

/** The checks of one component, each on the part of the page that shows it. */
function component(name: BaseComponent, checks: () => void): void {
  test.describe(name, () => {
    test.beforeEach(async ({ page }) => {
      await open(page, name);
    });
    checks();
  });
}

test.describe("base components", () => {
  component("button", () => {
    test("Enter and Space run it", async ({ page }) => {
      const { enabled } = samplesOf(page).button;
      await enabled.evaluate((element) => {
        element.addEventListener("click", () => {
          element.setAttribute("data-runs", String(Number(element.getAttribute("data-runs") ?? 0) + 1));
        });
      });
      await enabled.focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("Space");
      await expect(enabled).toHaveAttribute("data-runs", "2");
    });

    test("a disabled button cannot be used", async ({ page }) => {
      await expect(samplesOf(page).button.disabled).toBeDisabled();
    });

    test("it has primary, secondary, quiet and danger looks", async ({ page }) => {
      const looks = new Set<string>();
      for (const button of await samplesOf(page).button.looks.all()) looks.add(await lookOf(button));
      expect(looks.size).toBeGreaterThanOrEqual(4);
    });

    test("a button with an icon alone has a name", async ({ page }) => {
      const { iconOnly } = samplesOf(page).button;
      await expect(iconOnly).toHaveAccessibleName(/\S/);
      expect((await iconOnly.innerText()).trim()).toBe("");
    });
  });

  /** What a text field and a text area both do. */
  function fieldChecks(sample: (page: Page) => FieldSample): void {
    test("its label focuses it", async ({ page }) => {
      const { field, label } = sample(page);
      await label.click();
      await expect(field).toBeFocused();
    });

    test("its hint describes it", async ({ page }) => {
      const { field, hint } = sample(page);
      await expect(page.getByText(hint, { exact: true })).toBeVisible();
      await expect(field).toHaveAccessibleDescription(literally(hint));
    });

    test("a wrong answer shows its error under the field", async ({ page }) => {
      const { field, wrongText, error } = sample(page);
      await field.fill(wrongText);
      await field.blur();
      const message = page.getByText(error, { exact: true });
      await expect(message).toBeVisible();
      await expect(field).toHaveAttribute("aria-invalid", "true");
      await expect(field).toHaveAccessibleDescription(literally(error));
      const [fieldBox, messageBox] = [await field.boundingBox(), await message.boundingBox()];
      expect(messageBox?.y ?? 0).toBeGreaterThanOrEqual((fieldBox?.y ?? 0) + (fieldBox?.height ?? 0) - 1);
    });

    test("a disabled one cannot be used", async ({ page }) => {
      await expect(sample(page).disabled).toBeDisabled();
    });
  }

  component("text-field", () => {
    fieldChecks((page) => samplesOf(page)["text-field"]);

    test("it shows a placeholder", async ({ page }) => {
      await expect(samplesOf(page)["text-field"].field).toHaveAttribute("placeholder", /\S/);
    });
  });

  component("textarea", () => {
    fieldChecks((page) => samplesOf(page).textarea);

    test("it grows with its text up to a height, then scrolls", async ({ page }) => {
      const { field } = samplesOf(page).textarea;
      const height = () => field.evaluate((element) => element.getBoundingClientRect().height);
      const lines = (count: number) => Array.from({ length: count }, (_, line) => `Line ${line + 1}`).join("\n");
      await field.fill("");
      const empty = await height();
      await field.fill(lines(12));
      await expect.poll(height).toBeGreaterThan(empty);
      const grown = await height();
      await field.fill(lines(60));
      // Past its height, it stops growing and scrolls.
      await expect
        .poll(() => field.evaluate((element) => element.scrollHeight - element.clientHeight))
        .toBeGreaterThan(20);
      expect(await height()).toBeGreaterThanOrEqual(grown);
      expect(["auto", "scroll"]).toContain(await field.evaluate((element) => getComputedStyle(element).overflowY));
    });
  });

  component("checkbox", () => {
    test("it has on, off and mixed", async ({ page }) => {
      const { mixed, box, label } = samplesOf(page).checkbox;
      await expect(mixed).toBeChecked({ indeterminate: true });
      const on = await box.isChecked();
      await label.click();
      await expect(box).toBeChecked({ checked: !on });
    });

    test("its label and Space toggle it", async ({ page }) => {
      const { box, label } = samplesOf(page).checkbox;
      const on = await box.isChecked();
      await label.click();
      await expect(box).toBeChecked({ checked: !on });
      await box.focus();
      await page.keyboard.press("Space");
      await expect(box).toBeChecked({ checked: on });
    });
  });

  component("switch", () => {
    test("it tells its state, and Space and its label toggle it", async ({ page }) => {
      const { control, label } = samplesOf(page).switch;
      await expect(control).toHaveRole("switch");
      await expect(control).toHaveAccessibleName(/\S/);
      const on = await control.isChecked();
      await label.click();
      await expect(control).toBeChecked({ checked: !on });
      await control.focus();
      await page.keyboard.press("Space");
      await expect(control).toBeChecked({ checked: on });
    });

    test("a disabled switch cannot be used", async ({ page }) => {
      await expect(samplesOf(page).switch.disabled).toBeDisabled();
    });
  });

  component("radio-group", () => {
    test("the arrows move and choose, and the group is one tab stop", async ({ page }) => {
      const { group } = samplesOf(page)["radio-group"];
      const radios = group.getByRole("radio");
      await group.getByRole("radio", { checked: true }).focus();
      const first = await focusedIndex(radios);
      await page.keyboard.press("ArrowDown");
      const next = await focusedIndex(radios);
      expect(next).not.toBe(-1);
      expect(next).not.toBe(first);
      await expect(radios.nth(next)).toBeChecked();
      await page.keyboard.press("Tab");
      expect(await focusedIndex(radios)).toBe(-1);
      await page.keyboard.press("Shift+Tab");
      expect(await focusedIndex(radios)).toBe(next);
    });
  });

  component("select", () => {
    test("it opens, moves and closes at the keyboard", async ({ page }) => {
      const sample = samplesOf(page).select;
      if (sample.kind === "native") {
        // The browser's own select: it opens, moves and closes as the system does.
        const { control } = sample;
        expect(await control.evaluate((element) => element.tagName)).toBe("SELECT");
        await expect(control).toHaveAccessibleName(/\S/);
        await control.focus();
        await page.keyboard.press(sample.letter);
        await expect(control).toHaveValue(sample.valueAfterLetter);
        return;
      }
      const { trigger } = sample;
      await expect(trigger).toHaveAccessibleName(/\S/);
      const shown = ((await trigger.textContent()) ?? "").trim();
      for (const key of ["Enter", "Space", "Alt+ArrowDown"]) {
        await trigger.focus();
        await page.keyboard.press(key);
        const popup = await openedPopup(page, trigger);
        const options = popup.locator(OPTIONS);
        await expect.poll(() => activeIndex(options), `${key} opens it on an option`).not.toBe(-1);
        const before = await activeIndex(options);
        await page.keyboard.press("ArrowDown");
        await expect.poll(() => activeIndex(options)).not.toBe(before);
        await page.keyboard.press("Escape");
        await expect(popup).toBeHidden();
        await expect(trigger).toBeFocused();
        await expect(trigger).toHaveText(shown);
      }
      await trigger.focus();
      await page.keyboard.press("Enter");
      const popup = await openedPopup(page, trigger);
      const options = popup.locator(OPTIONS);
      await expect.poll(() => activeIndex(options)).not.toBe(-1);
      await page.keyboard.press(sample.letter);
      const labels = (await options.allInnerTexts()).map((text) => text.trim());
      await expect.poll(() => activeIndex(options)).toBe(labels.indexOf(sample.optionAfterLetter));
      await page.keyboard.press("Escape");
      await expect(trigger).toHaveText(shown);
    });
  });

  component("slider", () => {
    test("the arrows, Page Up and Down, Home and End move it, and it shows its value", async ({ page }) => {
      const { slider, output } = samplesOf(page).slider;
      const { min, max } = await rangeOf(slider);
      const value = async () => (await rangeOf(slider)).value;
      await slider.focus();
      await page.keyboard.press("Home");
      await expect.poll(value).toBe(min);
      await expect(output).toContainText(number(min));
      await page.keyboard.press("ArrowRight");
      await expect.poll(value).toBeGreaterThan(min);
      const step = (await value()) - min;
      await page.keyboard.press("PageUp");
      await expect.poll(value).toBeGreaterThan(min + 2 * step);
      await expect(output).toContainText(number(await value()));
      await page.keyboard.press("End");
      await expect.poll(value).toBe(max);
      await expect(output).toContainText(number(max));
      await page.keyboard.press("PageDown");
      await expect.poll(value).toBeLessThan(max - step);
      await page.keyboard.press("ArrowLeft");
      await expect(output).toContainText(number(await value()));
    });
  });

  component("tabs", () => {
    test("the arrows move between tabs, the row is one tab stop and the chosen tab is marked", async ({ page }) => {
      const { list } = samplesOf(page).tabs;
      const tabs = list.getByRole("tab");
      await list.getByRole("tab", { selected: true }).focus();
      const first = await focusedIndex(tabs);
      await page.keyboard.press("ArrowRight");
      const next = await focusedIndex(tabs);
      expect(next).not.toBe(-1);
      expect(next).not.toBe(first);
      if ((await tabs.nth(next).getAttribute("aria-selected")) !== "true") await page.keyboard.press("Enter");
      await expect(tabs.nth(next)).toHaveAttribute("aria-selected", "true");
      await expect(tabs.nth(first)).toHaveAttribute("aria-selected", "false");
      await page.keyboard.press("Tab");
      expect(await holdsFocus(list)).toBe(false);
      await page.keyboard.press("Shift+Tab");
      expect(await focusedIndex(tabs)).toBe(next);
    });
  });

  component("list", () => {
    test("the arrows, Home, End and the first letters move in it", async ({ page }) => {
      const { listbox } = samplesOf(page).list;
      const options = listbox.getByRole("option");
      const labels = (await options.allInnerTexts()).map((text) => text.trim().split("\n")[0]?.trim() ?? "");
      const enabled = await options.evaluateAll((all) =>
        all.map((option) => option.getAttribute("aria-disabled") !== "true"),
      );
      await options.first().click();
      await expect.poll(() => activeIndex(options)).toBe(0);
      await page.keyboard.press("ArrowDown");
      await expect.poll(() => activeIndex(options)).toBe(1);
      await page.keyboard.press("End");
      await expect.poll(() => activeIndex(options)).toBe(enabled.lastIndexOf(true));
      await page.keyboard.press("Home");
      await expect.poll(() => activeIndex(options)).toBe(0);
      // An item whose first letter no other item starts with.
      const initials = labels.map((label) => label.charAt(0).toLowerCase());
      const target = initials.findIndex(
        (initial, index) => index >= 2 && enabled[index] && initials.indexOf(initial) === initials.lastIndexOf(initial),
      );
      expect(target).toBeGreaterThan(0);
      await page.keyboard.press(initials[target] ?? "");
      await expect.poll(() => activeIndex(options)).toBe(target);
    });

    test("Enter and a double click open an item", async ({ page }) => {
      const { listbox, opened } = samplesOf(page).list;
      const options = listbox.getByRole("option");
      const labelOf = async (index: number) =>
        (await options.nth(index).innerText()).trim().split("\n")[0]?.trim() ?? "";
      await options.nth(1).click();
      await page.keyboard.press("Enter");
      await expect(opened).toContainText(await labelOf(1));
      await options.nth(2).dblclick();
      await expect(opened).toContainText(await labelOf(2));
    });

    test("the selection shows in its own colour", async ({ page }) => {
      const { listbox } = samplesOf(page).list;
      const selected = listbox.locator("[role=option][aria-selected=true]").first();
      const other = listbox.locator("[role=option]:not([aria-selected=true]):not([aria-disabled=true])").first();
      expect(await lookOf(selected)).not.toBe(await lookOf(other));
    });
  });

  component("table", () => {
    test("its header stays in sight while the rows scroll", async ({ page }) => {
      const { table } = samplesOf(page).table;
      const scrolled = await table.evaluate((element) => {
        let box = element.parentElement;
        while (box !== null && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
        if (box === null) return 0;
        box.scrollTop = box.scrollHeight;
        return box.scrollTop;
      });
      expect(scrolled).toBeGreaterThan(0);
      const gap = await table.evaluate((element) => {
        let box = element.parentElement;
        while (box !== null && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
        const header = element.querySelector("th, [role=columnheader]");
        if (box === null || header === null) return Number.POSITIVE_INFINITY;
        return Math.abs(header.getBoundingClientRect().top - box.getBoundingClientRect().top);
      });
      expect(gap).toBeLessThanOrEqual(2);
    });

    test("a header sorts the rows", async ({ page }) => {
      const { table } = samplesOf(page).table;
      // A column the rows are not sorted by yet.
      const column = await table
        .locator("th, [role=columnheader]")
        .filter({ has: page.getByRole("button") })
        .and(page.locator(":not([aria-sort=ascending]):not([aria-sort=descending])"))
        .first()
        .evaluate((cell) => [...(cell.parentElement?.children ?? [])].indexOf(cell));
      const header = table.locator("th, [role=columnheader]").nth(column);
      const cells = () =>
        table.evaluate(
          (element, index) =>
            [...element.querySelectorAll("tbody tr")].map((row) => row.children[index]?.textContent?.trim() ?? ""),
          column,
        );
      await header.getByRole("button").click();
      await expect(header).toHaveAttribute("aria-sort", "ascending");
      const up = await cells();
      await header.getByRole("button").click();
      await expect(header).toHaveAttribute("aria-sort", "descending");
      const down = await cells();
      expect(down).toEqual([...up].reverse());
      expect(down).not.toEqual(up);
    });

    test("a click and the arrows select a row", async ({ page }) => {
      const { table } = samplesOf(page).table;
      const rows = table.locator("tbody").getByRole("row");
      await rows.nth(0).locator("td, [role=cell], [role=gridcell]").first().click();
      await expect(rows.nth(0)).toHaveAttribute("aria-selected", "true");
      await page.keyboard.press("ArrowDown");
      await expect(rows.nth(1)).toHaveAttribute("aria-selected", "true");
      await expect(rows.nth(0)).not.toHaveAttribute("aria-selected", "true");
    });
  });

  component("dialog", () => {
    test("it keeps the focus inside, closes with Escape and gives the focus back", async ({ page }) => {
      const { trigger } = samplesOf(page).dialog;
      await trigger.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect.poll(() => holdsFocus(dialog)).toBe(true);
      for (const key of ["Tab", "Shift+Tab"]) {
        for (let count = 0; count < 6; count += 1) {
          await page.keyboard.press(key);
          await expect.poll(() => holdsFocus(dialog)).toBe(true);
        }
      }
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  });

  component("confirm-dialog", () => {
    test("it focuses the safe answer, marks the destructive one and takes Escape as cancel", async ({ page }) => {
      const { trigger, safe, destructive, dangerLook } = samplesOf(page)["confirm-dialog"];
      const colour = (element: typeof trigger) => element.evaluate((node) => getComputedStyle(node).backgroundColor);
      // Read before the dialog opens: the page behind a modal dialog is hidden from the queries.
      const danger = await colour(dangerLook);
      await trigger.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("alertdialog").or(page.getByRole("dialog"));
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: safe, exact: true })).toBeFocused();
      expect(await colour(dialog.getByRole("button", { name: destructive, exact: true }))).toBe(danger);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  });

  component("dropdown-menu", () => {
    test("it holds items, separators, a checked item, a disabled item and shortcuts", async ({ page }) => {
      const { trigger, shortcut } = samplesOf(page)["dropdown-menu"];
      await trigger.focus();
      await page.keyboard.press("Enter");
      const menu = page.getByRole("menu");
      await expect(menu).toBeVisible();
      await expect(menu.getByRole("menuitem").first()).toBeVisible();
      await expect(menu.getByRole("separator").first()).toBeAttached();
      await expect(menu.locator("[role^=menuitem][aria-checked=true]").first()).toBeAttached();
      await expect(menu.locator("[role^=menuitem][aria-disabled=true]").first()).toBeAttached();
      await expect(menu.getByText(shortcut, { exact: true })).toBeVisible();
    });

    test("the arrows move, Enter chooses, Escape closes and gives the focus back", async ({ page }) => {
      const { trigger } = samplesOf(page)["dropdown-menu"];
      const menu = page.getByRole("menu");
      const items = menu.locator("[role^=menuitem]");
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(menu).toBeVisible();
      await expect.poll(() => focusedIndex(items)).not.toBe(-1);
      const first = await focusedIndex(items);
      await page.keyboard.press("ArrowDown");
      await expect.poll(() => focusedIndex(items)).not.toBe(first);
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(trigger).toBeFocused();
      // Enter on an item chooses it, which closes the menu.
      await page.keyboard.press("Enter");
      await expect(menu).toBeVisible();
      await expect.poll(() => focusedIndex(items)).not.toBe(-1);
      await expect(items.nth(await focusedIndex(items))).toHaveRole("menuitem");
      await page.keyboard.press("Enter");
      await expect(menu).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  });

  component("tooltip", () => {
    test("it shows on hover and on keyboard focus, and hides with Escape", async ({ page }) => {
      const { trigger, text } = samplesOf(page).tooltip;
      const tip = page.getByText(text, { exact: true });
      await trigger.hover();
      await expect(tip).toBeVisible();
      await page.mouse.move(0, 0);
      await expect(tip).toBeHidden();
      // Reached by the keyboard.
      await trigger.focus();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Shift+Tab");
      await expect(trigger).toBeFocused();
      await expect(tip).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(tip).toBeHidden();
    });
  });

  component("progress-bar", () => {
    test("it shows its value, or none while the total is unknown", async ({ page }) => {
      const { determinate, indeterminate } = samplesOf(page)["progress-bar"];
      const valueOf = (bar: typeof determinate) =>
        bar.evaluate((element) =>
          element instanceof HTMLProgressElement
            ? element.hasAttribute("value")
              ? String(element.value)
              : null
            : element.getAttribute("aria-valuenow"),
        );
      await expect(determinate).toHaveRole("progressbar");
      await expect(determinate).toHaveAccessibleName(/\S/);
      expect(Number.isFinite(Number(await valueOf(determinate)))).toBe(true);
      expect(await valueOf(determinate)).not.toBeNull();
      await expect(indeterminate).toHaveRole("progressbar");
      await expect(indeterminate).toHaveAccessibleName(/\S/);
      expect(await valueOf(indeterminate)).toBeNull();
    });
  });

  component("spinner", () => {
    test("it has a label and moves less under reduced motion", async ({ page }) => {
      const { spinner } = samplesOf(page).spinner;
      await expect(spinner).toHaveAccessibleName(/\S/);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const normal = await motionOf(spinner);
      expect(normal.name).not.toBe("none");
      await page.emulateMedia({ reducedMotion: "reduce" });
      const reduced = await motionOf(spinner);
      const less = reduced.name === "none" || reduced.iterations !== "infinite" || reduced.seconds > normal.seconds;
      expect(less, `under reduced motion: ${JSON.stringify(reduced)}`).toBe(true);
    });
  });

  component("toast", () => {
    test("each look shows a notice that is announced and never takes the focus", async ({ page }) => {
      const { notices } = samplesOf(page).toast;
      expect(new Set(notices.map((notice) => notice.tone))).toEqual(new Set(["info", "success", "warning", "error"]));
      for (const { trigger, text } of notices) {
        await trigger.focus();
        await page.keyboard.press("Enter");
        const notice = page.getByText(text, { exact: true }).last();
        await expect(notice).toBeVisible();
        await expect(trigger).toBeFocused();
        // In a live region: the notice's own, or the one an announcer reads it from.
        const announced = () =>
          page.evaluate(
            (words) =>
              [
                ...document.querySelectorAll(
                  "[aria-live]:not([aria-live=off]), [role=status], [role=alert], [role=log]",
                ),
              ].some((region) => region.textContent?.includes(words) === true),
            text,
          );
        await expect.poll(announced, `"${text}" is in a live region`).toBe(true);
      }
    });

    test("a notice goes away by itself, but stays while hovered", async ({ page }) => {
      test.slow();
      const { notices, lifetime } = samplesOf(page).toast;
      const [{ trigger, text }] = notices as [(typeof notices)[number]];
      await trigger.click();
      const notice = page.getByText(text, { exact: true }).last();
      await expect(notice).toBeVisible();
      await notice.hover();
      await page.waitForTimeout(lifetime + 1000);
      await expect(notice).toBeVisible();
      await page.mouse.move(0, 0);
      await expect(notice).toBeHidden({ timeout: lifetime + 3000 });
    });

    test("a notice can hold an action", async ({ page }) => {
      const { withAction } = samplesOf(page).toast;
      await withAction.trigger.click();
      const notice = page.getByText(withAction.text, { exact: true }).last();
      await expect(notice).toBeVisible();
      // The action is a button of the notice itself.
      const held = await notice.evaluate((element, action) => {
        for (
          let box = element.parentElement, level = 0;
          box !== null && level < 4;
          box = box.parentElement, level += 1
        ) {
          const named = [...box.querySelectorAll("button")].some(
            (button) => (button.getAttribute("aria-label") ?? button.textContent ?? "").trim() === action,
          );
          if (named) return true;
        }
        return false;
      }, withAction.action);
      expect(held).toBe(true);
    });
  });

  component("alert", () => {
    test("it has info, success, warning and error looks, each with its icon", async ({ page }) => {
      const { alerts } = samplesOf(page).alert;
      const count = await alerts.count();
      expect(count).toBeGreaterThanOrEqual(4);
      const looks = new Set<string>();
      for (let index = 0; index < count; index += 1) {
        const alert = alerts.nth(index);
        await expect(alert.locator("svg, [role=img]").first()).toBeAttached();
        expect((await alert.innerText()).trim()).not.toBe("");
        looks.add(await lookOf(alert));
      }
      expect(looks.size).toBeGreaterThanOrEqual(4);
    });
  });

  component("badge", () => {
    test("it has neutral, accent, success, warning and danger looks", async ({ page }) => {
      const { badges } = samplesOf(page).badge;
      const looks = new Set<string>();
      for (const badge of await badges.all()) looks.add(await lookOf(badge));
      expect(looks.size).toBeGreaterThanOrEqual(5);
    });
  });

  component("empty-state", () => {
    test("it holds an icon, a title, a text and an action", async ({ page }) => {
      const { root, title } = samplesOf(page)["empty-state"];
      await expect(root.locator("svg, [role=img]").first()).toBeAttached();
      await expect(root.getByText(title, { exact: true })).toBeVisible();
      expect((await root.innerText()).length).toBeGreaterThan(title.length + 10);
      await expect(root.getByRole("button").first()).toBeVisible();
    });
  });

  component("card", () => {
    test("it holds a title, content and actions on the surface colour", async ({ page }) => {
      const { root, title } = samplesOf(page).card;
      await expect(root.getByText(title, { exact: true })).toBeVisible();
      await expect(root.getByRole("button").first()).toBeVisible();
      expect((await root.innerText()).length).toBeGreaterThan(title.length + 10);
      expect(isTransparent(await root.evaluate((element) => getComputedStyle(element).backgroundColor))).toBe(false);
    });
  });

  component("separator", () => {
    test("it shows horizontal and vertical", async ({ page }) => {
      const { horizontal, vertical } = samplesOf(page).separator;
      const across = await horizontal.boundingBox();
      const down = await vertical.boundingBox();
      expect(across !== null && across.width > across.height && across.height > 0, JSON.stringify(across)).toBe(true);
      expect(down !== null && down.height > down.width && down.width > 0, JSON.stringify(down)).toBe(true);
      if ((await vertical.getAttribute("role")) === "separator") {
        await expect(vertical).toHaveAttribute("aria-orientation", "vertical");
      }
    });
  });

  component("collapsible", () => {
    test("a click, Enter and Space open and close it, and it says whether it is open", async ({ page }) => {
      const { trigger, content } = samplesOf(page).collapsible;
      const shown = page.getByText(content);
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(shown).toBeHidden();
      await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(shown).toBeVisible();
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(shown).toBeHidden();
      await page.keyboard.press("Space");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
    });
  });
});

test.describe("accessibility audit", () => {
  // Each part of the page that shows a base component, once.
  const parts = [...new Set(BASE_COMPONENTS.map((name) => gallery.address(name)))];
  for (const scheme of ["light", "dark"] as const) {
    for (const part of parts) {
      test(`${part} in the ${scheme} theme`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(part);
        await gallery.ready(page);
        if (gallery.followSystemTheme) {
          await gallery.followSystemTheme(page);
          await gallery.ready(page);
        }
        const lightness = await pageLightness(page);
        expect(scheme === "dark" ? lightness < 0.5 : lightness > 0.5, `lightness ${lightness}`).toBe(true);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        const found = violations.map((violation) => ({
          rule: violation.id,
          impact: violation.impact,
          help: violation.help,
          nodes: violation.nodes.slice(0, 5).map((node) => `${node.target.join(" ")}: ${node.failureSummary ?? ""}`),
          count: violation.nodes.length,
        }));
        expect(found).toEqual([]);
      });
    }
  }
});
