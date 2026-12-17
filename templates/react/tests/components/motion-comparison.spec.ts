import { expect, test } from "@playwright/test";

test("the three previews agree after reversal, interruption and reduced motion", async ({ page }) => {
  await page.goto("/#/components?family=interface");
  const button = page.getByRole("button", { name: "Toggle preview", exact: true });
  const tracks = page.locator("[data-preview]");
  await expect(button).toBeVisible();
  await button.focus();
  // Freeze each visual timeline on creation, before the browser can draw a frame.
  await page.evaluate(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const effect = animate.call(this, frames, options);
      if (this.hasAttribute("data-preview")) {
        effect.pause();
        effect.currentTime = 50;
      }
      return effect;
    };
  });
  const snapshot = () =>
    tracks.evaluateAll((elements) =>
      elements.map((element) => {
        const { opacity, transform } = getComputedStyle(element);
        return { opacity: Number(opacity), transform, count: element.getAnimations().length };
      }),
    );
  const settled = async (shown: boolean) => {
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-pressed", String(shown));
    await expect.poll(snapshot).toEqual(Array(3).fill({ opacity: Number(shown), transform: "none", count: 0 }));
  };

  await button.press("Enter");
  const first = await snapshot();
  expect(first.map((item) => item.count)).toEqual([1, 1, 0]);
  expect(first[0]!.transform).not.toBe("none");
  expect(first[1]!.transform).toBe("none");
  expect(first[1]!.opacity).toBeGreaterThan(0);
  expect(first[1]!.opacity).toBeLessThan(1);
  expect(first[2]!.opacity).toBe(1);

  await button.press("Enter");
  const reversed = await snapshot();
  expect(reversed.map((item) => item.count)).toEqual([1, 1, 0]);
  expect(reversed[0]!.opacity).toBeLessThan(first[0]!.opacity);
  await tracks.evaluateAll((elements) => elements.forEach((el) => el.getAnimations().forEach((a) => a.finish())));
  await settled(false);
  await button.press("Enter");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await settled(true);
  await button.press("Enter");
  await settled(false);
});
