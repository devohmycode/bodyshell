import { expect, test } from "@playwright/test";

const agents = "/#/components?family=agents";

test("the result belongs to one approved call and lists only applied changes", async ({ page }) => {
  await page.goto(agents);
  const review = page.locator('[data-slot="edit-approval"]');
  const proposal = review.getByRole("group", { name: "Proposed changes" });
  const result = review.getByRole("group", { name: "Applied changes" });
  await expect(review).toHaveAttribute("data-call-id", "edit-1");
  await expect(review).toContainText("src/theme/");
  await expect(proposal).toContainText("src/theme/spacing.ts");
  await expect(proposal).toContainText("export const gap = 10");
  await expect(result).toHaveCount(0);
  await page.getByRole("button", { name: "Include the settings file" }).click();
  await expect(review).toHaveAttribute("data-call-id", "edit-2");
  await expect(proposal).toContainText("src/settings.ts");
  await review.getByRole("button", { name: "Allow once" }).dblclick();
  await expect(review).toHaveAttribute("data-status", "approved");
  await expect(review.getByRole("button", { name: /edit_files.*edit-2/ })).toHaveCount(1);
  await expect(result).toHaveCount(1);
  await expect(result).toContainText("export const radius = 8");
  await expect(result).not.toContainText("export const gap = 10");
  await expect(result).not.toContainText("src/settings.ts");
  await expect(proposal).toContainText("src/settings.ts");
  await page.getByRole("button", { name: "Limit to the theme folder" }).click();
  await expect(review).toHaveAttribute("data-call-id", "edit-3");
  await expect(review).toHaveAttribute("data-status", "pending");
  await expect(proposal).not.toContainText("src/settings.ts");
  await expect(result).toHaveCount(0);
  await expect(review.getByRole("button", { name: "Allow once" })).toBeEnabled();
});

test("denial, cancellation and expiry close the request without running the edit", async ({ page }) => {
  await page.goto(agents);
  const review = page.locator('[data-slot="edit-approval"]');
  await review.getByRole("button", { name: "Deny" }).click();
  await expect(review).toHaveAttribute("data-status", "denied");
  await expect(review.getByRole("status")).toHaveText("Denied");
  await expect(review.getByRole("button", { name: /edit_files/ })).toHaveCount(0);
  await page.getByRole("button", { name: "New request" }).click();
  await review.getByRole("button", { name: "Cancel request" }).click();
  await expect(review).toHaveAttribute("data-status", "cancelled");
  await expect(review.getByRole("status")).toHaveText("Request cancelled");
  await expect(review.getByRole("button", { name: /edit_files/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Receive an expired request" }).click();
  await expect(review).toHaveAttribute("data-status", "expired");
  await expect(review.getByRole("status")).toHaveText("Request expired");
  await expect(review.getByRole("button", { name: /edit_files|Allow once/ })).toHaveCount(0);
  await expect(review.getByRole("group", { name: "Applied changes" })).toHaveCount(0);
});
