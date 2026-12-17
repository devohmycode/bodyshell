import type { CDPSession, Page } from "@playwright/test";

// A system that reduces transparency (macOS runners do) turns every effect off: these tests set that preference
// themselves, through Chromium, along with the media features they change. Playwright cannot emulate it.
interface Media {
  colorScheme?: "light" | "dark";
  contrast?: "more" | "no-preference";
  forcedColors?: "active" | "none";
}

const sessions = new WeakMap<Page, { cdp: CDPSession; state: Required<Media> }>();

export async function emulate(page: Page, change: Media = {}) {
  let entry = sessions.get(page);
  if (!entry) {
    const state: Required<Media> = { colorScheme: "light", contrast: "no-preference", forcedColors: "none" };
    entry = { cdp: await page.context().newCDPSession(page), state };
    sessions.set(page, entry);
  }
  Object.assign(entry.state, change);
  await entry.cdp.send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-reduced-transparency", value: "no-preference" },
      { name: "prefers-color-scheme", value: entry.state.colorScheme },
      { name: "prefers-contrast", value: entry.state.contrast },
      { name: "forced-colors", value: entry.state.forcedColors },
    ],
  });
}
