import assert from "node:assert/strict";

// Keep the gallery's timing, scroller and rendering code. Only replace the two
// English paragraphs, in memory, so both renderers receive the same workload.
const paragraph = "An example theme uses a background and an accent. ".repeat(11).slice(0, 511);
export const answer = [paragraph, paragraph].join("\n\n");
export const scenarios = ["palette", "list", "theme", "menu", "stream"];

export function withLongAnswer(script) {
  return script
    .replace(
      /A theme fits in two colours: the background and the accent\. (?:The derivePalette function derives every other one from them and keeps text readable on each surface|The rest of the palette is derived from them, and text stays readable on every surface)\./,
      paragraph,
    )
    .replace(
      /Add (?:an entry to SPECS in src\/theme\/bundledThemes\.ts, then choose|a block of variables to src\/styles\/theme\.css, then pick) the theme in Settings, Appearance\. The change fades in, unless the system asks (?:to reduce motion|for reduced motion)\./,
      paragraph,
    );
}

export async function prepare(page, stack, scenario) {
  const react = stack === "react";
  const family =
    scenario === "stream"
      ? "agents"
      : react
        ? "interface"
        : ["menu", "palette"].includes(scenario)
          ? "overlays"
          : "controls";
  const settings = react ? "settings?category=appearance" : "settings/appearance";
  await page.goto(
    "http://localhost/#/" + (scenario === "theme" ? settings : "components?family=" + family),
  );
  const button = (name) => page.getByRole("button", { name, exact: true });
  const listName = react ? "Documents" : "Files";
  const targets = {
    palette: button(react ? "Open the command palette" : "Open the palette"),
    menu: page.getByText(
      react
        ? "Right-click here, or press and hold"
        : "Right click, long press or the Menu key in this area",
      { exact: true },
    ),
    list: page.getByRole("listbox", { name: listName, exact: true }).getByRole("option").first(),
    theme: react
      ? page.locator("#setting-mode")
      : page.getByRole("button", { name: /^Theme Light$/ }),
    stream: button("Change the font"),
  };
  const target = targets[scenario];
  await target.waitFor({ state: "visible" });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await target.scrollIntoViewIfNeeded();
  if (scenario === "list") await target.click();
  if (scenario === "theme") {
    if (react) await target.selectOption("light");
    else await target.click();
    assert.equal(await page.locator("html.dark").count(), 0);
  }
  if (scenario === "stream") {
    const text = await page
      .locator('[role="log"] [data-status="complete"][aria-busy]')
      .textContent();
    assert.equal(text.replaceAll("\n", ""), paragraph + paragraph, "Unexpected gallery answer");
  }
  return async () => {
    await page.evaluate(observe, { scenario, listName, paragraph, react });
    if (scenario === "list") await page.keyboard.press("ArrowDown");
    else if (scenario === "theme" && react) await target.selectOption("dark");
    else if (scenario === "theme")
      await page.getByRole("option", { name: "Dark", exact: true }).click();
    else await target.click({ button: scenario === "menu" ? "right" : "left" });
    return page.evaluate(() => window.observation);
  };
}

// Runs in Chromium. Start the clock at event delivery, not at the Playwright
// call. The frame after the first visible result is a paint opportunity, not
// a measurement of when the physical monitor presented the image.
function observe({ scenario, listName, paragraph, react }) {
  window.observation = new Promise((resolve, reject) => {
    const event = {
      palette: "click",
      menu: "contextmenu",
      stream: "click",
      list: "keydown",
      theme: react ? "change" : "click",
    }[scenario];
    const log = document.querySelector('[role="log"]');
    const option = document.querySelectorAll(
      '[role="listbox"][aria-label="' + listName + '"] [role="option"]',
    )[1];
    const visible = (node) =>
      node?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    let start, previous, latency, firstDisplayMs, rendered, streamStart, end, frame;
    const frames = [];
    let repeatedTimestamps = 0;
    const timer = setTimeout(
      () => {
        cancelAnimationFrame(frame);
        reject(
          new Error(
            "Timed out observing " +
              scenario +
              " (started at " +
              start +
              ", latency " +
              latency +
              ")",
          ),
        );
      },
      scenario === "stream" ? 35000 : 5000,
    );

    function tick(timestamp) {
      // Multiple callbacks with the same timestamp are one rendering opportunity.
      if (timestamp === previous) {
        repeatedTimestamps++;
        frame = requestAnimationFrame(tick);
        return;
      }
      if (previous !== undefined) frames.push(timestamp - previous);
      previous = timestamp;
      const now = performance.now();
      if (rendered && latency === undefined) {
        firstDisplayMs = now - start;
        latency = now - (streamStart ?? start);
      }
      if (!rendered) {
        switch (scenario) {
          case "palette":
            rendered = visible(document.querySelector('[role="dialog"] [role="combobox"]'));
            break;
          case "menu":
            rendered = visible(document.querySelector('[role="menu"] [role="menuitem"]'));
            break;
          case "theme":
            rendered = document.documentElement.classList.contains("dark");
            break;
          case "list":
            rendered = option.matches(":focus, [data-highlighted], [aria-selected=true]");
            break;
          case "stream": {
            const stream = log.querySelector('[data-status="streaming"][aria-busy]');
            if (stream) streamStart ??= now;
            rendered = visible(stream) && stream.textContent.length > 0;
          }
        }
      }
      if (latency !== undefined && end === undefined) {
        if (scenario !== "stream") end = now;
        else {
          const replies = log.querySelectorAll('[data-status="complete"][aria-busy]');
          if (
            replies.length === 2 &&
            replies[1].textContent.replaceAll("\n", "") === paragraph + paragraph
          )
            end = now;
        }
      }
      if (end !== undefined && now - end >= 500) {
        clearTimeout(timer);
        const distance =
          log && scenario === "stream" ? log.scrollHeight - log.clientHeight - log.scrollTop : null;
        resolve({
          latencyMs: latency,
          firstDisplayMs,
          responseMs: end - start,
          frames,
          repeatedTimestamps,
          distanceFromEndPx: distance,
        });
      } else frame = requestAnimationFrame(tick);
    }

    window.addEventListener(
      event,
      () => {
        start = performance.now();
        frame = requestAnimationFrame(tick);
      },
      { capture: true, once: true },
    );
  });
}
