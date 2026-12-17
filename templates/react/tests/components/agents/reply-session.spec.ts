import { expect, test } from "@playwright/test";
import { startHistory, updateHistory } from "../../../src/components/ui/lib/reply-history.ts";

const agents = "/#/components?family=agents";

test("a stale timer, duplicate request or repeated delivery cannot advance the conversation", () => {
  const paused = startHistory(["a", "a", "b"]);
  const resume = { type: "resume", runId: 1 } as const;
  const started = updateHistory(paused, resume);
  expect(updateHistory(started, resume)).toBe(started);
  expect(started.attempts[1]?.fromRunId).toBe(1);
  const tick = { type: "next", runId: 2, cursor: 1, length: 3 } as const;
  const advanced = updateHistory(started, tick);
  expect(updateHistory(advanced, tick)).toBe(advanced);
  const send = { type: "send", id: "a", branch: "original" } as const;
  const sent = updateHistory(advanced, send);
  expect(updateHistory(sent, send)).toBe(sent);
  const fork = updateHistory(sent, { type: "restore" });
  expect(updateHistory(fork, { type: "restore" })).toBe(fork);
  expect(updateHistory(fork, { ...tick, cursor: 2 })).toBe(fork);
  const done = updateHistory(fork, { ...tick, runId: 3, length: 2 });
  expect(done.sent).toEqual([
    { id: "a", branch: "original" },
    { id: "b", branch: "alternative" },
  ]);
  const resumed = updateHistory(done, { type: "resume", runId: 2 });
  const final = updateHistory(resumed, { ...tick, runId: 4, cursor: 2 });
  expect(final.sent).toEqual(done.sent);
  expect(final.pending).toEqual([]);
  expect(paused.pending).toEqual(["a", "b"]);
});

test("resuming a stopped reply continues at its cursor and delivers only pending messages", async ({ page }) => {
  await page.goto(agents);
  const session = page.locator("[data-slot=reply-session]");
  const original = session.locator("[data-branch=original]");
  const button = (name: string) => session.getByRole("button", { name, exact: true });
  await expect(original).toHaveAttribute("data-status", "stopped");
  await button("Send now").first().click();
  await button("Remove from the queue").first().click();
  await expect(original.locator("[data-message-id=q1]")).toHaveCount(1);
  await button("Resume").click();
  await expect(original).toContainText("Open Appearance");
  await button("Stop").click();
  await expect(original).toHaveAttribute("data-status", "stopped");
  await expect(original).not.toContainText("Check the sidebar");
  await button("Resume").dblclick();
  await expect(original).toHaveAttribute("data-run-id", "3");
  await expect(original).toHaveAttribute("data-status", "done");
  await expect(original.locator("[data-message-id]")).toHaveText([/high-contrast/, /README/]);
  await expect(button("Resume")).toBeDisabled();
  await expect(button("Send now")).toHaveCount(0);
  await button("Restore").click();
  await button("Compare replies").click();
  await expect(session.locator("[data-branch=alternative]")).toHaveAttribute("data-status", "done");
  await expect(session.locator("[data-message-id]")).toHaveCount(2);
  await expect(session.locator("[data-call-id=edit-theme]")).toHaveCount(1);
});

test("restoring forks a reply without cloning the original queue or executing the edit", async ({ page }) => {
  await page.goto(agents);
  const session = page.locator("[data-slot=reply-session]");
  const button = (name: string) => session.getByRole("button", { name, exact: true });
  await button("Resume").click();
  await button("Restore").click();
  await button("Compare replies").click();
  const original = session.locator("[data-branch=original]");
  const fork = session.locator("[data-branch=alternative]");
  await expect(original).toContainText("The new theme is ready.");
  await expect(original).toHaveAttribute("data-status", "stopped");
  await expect(fork).toHaveAttribute("data-status", "done");
  await expect(fork.locator("[data-message-id]")).toHaveCount(3);
  await button("Compare replies").click();
  await button("Previous version").click();
  await expect(fork).toHaveCount(0);
  await button("Resume").click();
  await expect(original).toHaveAttribute("data-status", "done");
  await expect(original.locator("[data-message-id]")).toHaveCount(0);
  await button("Next version").click();
  await expect(fork.locator("[data-message-id]")).toHaveCount(3);
  await expect(session.locator("[data-call-id=edit-theme]")).toHaveCount(1);
  await button("Restore").waitFor({ state: "detached" });
});

test.describe("in French", () => {
  test.use({ viewport: { width: 400, height: 820 }, locale: "fr-FR" });
  test("the continuation keeps its checkpoint and queue", async ({ page }) => {
    await page.goto(agents);
    const session = page.locator("[data-slot=reply-session]");
    await session.getByRole("button", { name: "Restaurer", exact: true }).click();
    await session.getByRole("button", { name: "Arrêter", exact: true }).click();
    await expect(session).toContainText("En pause");
    expect(await session.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    await session.getByRole("button", { name: "Reprendre", exact: true }).click();
    await expect(session.locator("[data-message-id=q3]")).toHaveText(/Puis mets à jour le README/);
  });
});
