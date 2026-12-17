// Mount generated components on a disposable page. The agent profile has no gallery.
import assert from "node:assert/strict";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { applyEvent } from "./replay.mjs";

const [, , directory, output, option = "--runs=1"] = process.argv;
assert(directory && output && /^--runs=[1-9]\d*$/.test(option),
  "conversation.mjs PROJECTS OUTPUT [--runs=5]");
const root = resolve(directory);
const runs = Number(option.split("=")[1]);
const { chromium, expect } = createRequire(join(root, "full/react/package.json"))("@playwright/test");
const events = JSON.parse(await readFile(new URL("demo.json", import.meta.url), "utf8"));

function milestones() {
  let history = [];
  const steps = [];
  for (const event of events) {
    history = applyEvent(history, event);
    const run = history.at(-1);
    const calls = run.calls;
    const details = calls.map(c => c.target + " " + c.state).join(", ");
    if (calls.at(-1)?.decision === "deny") steps.push({ summary: "Edit denied", details });
    if (calls.filter(c => c.state === "running").length === 2)
      steps.push({ summary: "Reading two files", details });
    if (run.state === "failed") steps.push({ summary: run.message, details });
    if (event.type === "resume") steps.push({ summary: "Resuming tests", details });
    if (event.type === "stopped") steps.push({ summary: "Tests stopped", details });
    if (run.state === "done") steps.push({ summary: "Writing the answer", details: calls.at(-1).result });
  }
  assert.deepEqual(steps.map(s => s.summary), [
    "Edit denied", "Reading two files", "The tests could not start.",
    "Resuming tests", "Tests stopped", "Resuming tests", "Writing the answer",
  ]);
  assert.equal(steps.at(-1).details, "12 passed, 0 failed.");
  const answer = (history.at(-1).text + " ").repeat(24).slice(0, 1024);
  assert.equal(answer.length, 1024);
  return { steps, answer };
}

async function measure(page, url, count) {
  const { steps, answer } = milestones();
  await page.addInitScript(n => { window.count = n; }, count);
  await page.goto(url);
  const log = page.getByRole("log");
  const status = page.getByRole("status");
  await expect(log.locator("[data-from]")).toHaveCount(count);
  await expect(log).toHaveAttribute("aria-live", "off");
  await expect(status).toHaveAttribute("aria-atomic", "true");
  await expect(log.locator('[aria-live="polite"],[aria-live="assertive"],[role=status]')).toHaveCount(0);
  await status.evaluate(node => {
    window.announced = [];
    new MutationObserver(() => window.announced.push(node.textContent))
      .observe(node, { subtree: true, childList: true, characterData: true });
  });
  const distance = () => log.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight);
  await expect.poll(distance).toBeLessThan(2);
  if (count === 500) {
    // A shrinking viewport must keep the latest reply visible until the reader leaves it.
    await log.evaluate(el => { el.style.maxHeight = "150px"; });
    await expect.poll(distance).toBeLessThan(2);
    await log.focus();
    await page.keyboard.press("Control+Home");
    await expect(page.getByRole("button")).toBeVisible();
    await expect.poll(() => log.evaluate(el => el.scrollTop)).toBe(0);
    // Deliver the next chunk in the same task, before the jump's scroll event.
    await page.getByRole("button").evaluate(button => {
      button.click();
      window.update({ text: "More text ".repeat(120), summary: "" });
    });
    await expect(log).toBeFocused();
    await expect(log).toContainText("More text");
    await expect.poll(distance).toBeLessThan(2);
    await log.evaluate(el => {
      el.style.maxHeight = "";
      el.scrollTo(0, 0);
    });
    await expect(page.getByRole("button")).toBeVisible();
  }
  for (const step of steps) {
    await page.evaluate(value => window.update({ ...value, text: "" }), step);
    await expect(status).toHaveText(step.summary);
    if (step.details) await expect(log).toContainText(step.details);
  }
  const metrics = await page.evaluate(async ({ answer, step }) => {
    const stream = document.querySelector("[data-status=streaming]");
    const frames = [];
    let last, first, frame, end;
    const observe = time => {
      if (last !== undefined) frames.push(time - last);
      last = time;
      frame = requestAnimationFrame(observe);
    };
    frame = requestAnimationFrame(observe);
    const start = performance.now();
    await new Promise((resolve, reject) => {
      let cursor = 0;
      const timer = setInterval(() => {
        cursor += 4;
        window.update({ ...step, text: answer.slice(0, cursor) });
        if (cursor === answer.length) clearInterval(timer);
      }, 40);
      const observer = new MutationObserver(() => {
        if (!stream.textContent) return;
        if (stream.getAttribute("aria-busy") !== "true") reject(new Error("Fragment announced too early"));
        first ??= new Promise(done => requestAnimationFrame(() => done(performance.now() - start)));
        if (stream.textContent === answer) {
          observer.disconnect();
          requestAnimationFrame(() => {
            cancelAnimationFrame(frame);
            end = performance.now();
            resolve();
          });
        }
      });
      observer.observe(stream, { childList: true, characterData: true, subtree: true });
      setTimeout(() => reject(new Error("Incomplete reply")), 30000);
    });
    window.update({ ...step, text: answer, done: true, summary: "Answer ready" });
    return { frames, totalMs: end - start, firstDisplayMs: await first };
  }, { answer, step: steps.at(-1) });
  await expect(status).toHaveText("Answer ready");
  await expect(log.locator("[data-status=complete]")).toHaveAttribute("aria-busy", "false");
  assert.deepEqual(await page.evaluate(() => window.announced), [...steps.map(s => s.summary), "Answer ready"]);
  if (count === 500) {
    assert.equal(await log.evaluate(el => el.scrollTop), 0);
    await expect(log.locator("[data-from]").first()).toBeInViewport();
    await page.getByRole("button").click();
    await expect(log).toBeFocused();
    await expect(page.getByRole("button")).toHaveCount(0);
  }
  await expect.poll(distance).toBeLessThan(2);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const sample = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics
    .map(({ name, value }) => [name, value]));
  await delay(1000);
  const before = await sample();
  await delay(1000);
  const after = await sample();
  metrics.idleTaskMsPerSecond = 1000 * (after.TaskDuration - before.TaskDuration) / (after.Timestamp - before.Timestamp);
  return metrics;
}

async function exercise(browser, stack, profile) {
  const project = join(root, profile, stack);
  const vite = await import(pathToFileURL(join(project, "node_modules/vite/dist/node/index.js")));
  const folder = await mkdtemp(join(project, "conversation-"));
  const outDir = join(folder, "build");
  let host;
  try {
    const file = stack === "react" ? "conversation.jsx" : "conversation.js";
    await copyFile(new URL(file, import.meta.url), join(folder, file));
    const input = join(folder, "index.html");
    await writeFile(input, `<!doctype html><html lang="en"><meta charset="utf-8">
      <main style="width:480px;height:340px"></main><script type="module" src="./${file}"></script></html>`);
    await vite.build({ root: project, logLevel: "error", build: { outDir, rolldownOptions: { input } } });
    host = await vite.preview({ root: project, configFile: false, build: { outDir },
      preview: { host: "127.0.0.1", port: 0 } });
    const origin = "http://127.0.0.1:" + host.httpServer.address().port;
    const samples = { short: [], long: [] };
    for (let run = 0; run < runs; run++) {
      for (const size of run % 2 ? ["long", "short"] : ["short", "long"]) {
        const page = await browser.newPage({ locale: "en-US", serviceWorkers: "block" });
        try {
          const errors = [];
          page.on("pageerror", error => errors.push(error.message));
          await page.route("**/*", route => {
            if (new URL(route.request().url()).origin === origin) return route.continue();
            errors.push(route.request().url());
            return route.abort();
          });
          const sample = await measure(page, origin + "/" + basename(folder) + "/", size === "long" ? 500 : 2);
          assert.deepEqual(errors, []);
          samples[size].push(sample);
          console.log(stack, profile, size, run + 1, sample.firstDisplayMs, sample.totalMs);
        } finally {
          await page.close();
        }
      }
    }
    return samples;
  } finally {
    await host?.close();
    await rm(folder, { recursive: true, force: true });
  }
}

const browser = await chromium.launch();
try {
  const result = {};
  for (const stack of ["react", "vue"]) {
    result[stack] = {};
    for (const profile of ["agent", "full"]) {
      result[stack][profile] = await exercise(browser, stack, profile);
      await writeFile(output, JSON.stringify(result, null, 2) + "\n");
    }
  }
} finally {
  await browser.close();
}
