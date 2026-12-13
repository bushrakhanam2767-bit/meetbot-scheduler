import { test, expect } from "@playwright/test";

const EMAIL = "manager@meetbot.dev";
const PASSWORD = "Demo@12345";

type Result = { item: string; status: "PASS" | "FAIL"; note?: string };

test("full e2e flow: login, pages, availability, meeting, slots, schedule, notes, task, dashboard", async ({ page }) => {
  const results: Result[] = [];
  const check = async (item: string, fn: () => Promise<void>) => {
    try {
      await fn();
      results.push({ item, status: "PASS" });
    } catch (e: any) {
      results.push({ item, status: "FAIL", note: String(e?.message || e) });
    }
  };

  await check("login", async () => {
    await page.goto("/login");
    await page.locator('input[type="email"]').fill(EMAIL);
    await page.locator('input[type="password"]').fill(PASSWORD);
    await page.getByRole("button", { name: /Sign in/ }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText("Dashboard")).toBeVisible();
  });

  for (const [item, path, heading] of [
    ["dashboard page", "/dashboard", "Dashboard"],
    ["availability page", "/availability", "Availability"],
    ["meetings page", "/meetings", "Meetings"],
    ["tasks page", "/tasks", "Tasks"],
    ["profile page", "/profile", "Profile"],
  ]) {
    await check(item, async () => {
      await page.goto(path);
      await expect(page.getByText(heading)).toBeVisible();
    });
  }

  await check("add availability", async () => {
    await page.goto("/availability");
    await page.getByLabel("Day").click();
    await page.getByRole("option", { name: "Monday" }).click();
    const timeInputs = page.locator('input[type="time"]');
    await timeInputs.first().fill("09:00");
    await timeInputs.nth(1).fill("12:00");
    await page.getByRole("button", { name: /Add window/ }).click();
    await page.waitForTimeout(1000);
    await expect(page.getByText(/Monday \u00b7 09:00\u201312:00/)).toBeVisible();
  });

  let meetingTitle = "";
  await check("create meeting", async () => {
    await page.goto("/meetings");
    await expect(page.getByText("Meetings")).toBeVisible();
    await page.getByRole("button", { name: /Create meeting/ }).click();
    meetingTitle = "E2E " + Date.now();
    await page.getByLabel("Title").fill(meetingTitle);
    await page.getByLabel("Duration (minutes)").fill("30");
    await page.locator('label:has-text("Participants")').locator("..").click();
    await page.getByRole("option", { name: /Priya/ }).click();
    // Wide range (Dec 14-16, browser-local) robustly covers Kolkata Tue Dec 15
    // regardless of browser TZ; manager+Priya share Tue 09-12 & 13-17 availability.
    await page.locator('input[type="datetime-local"]').first().fill("2026-12-14T00:00");
    await page.locator('input[type="datetime-local"]').nth(1).fill("2026-12-16T23:00");
    await page.getByRole("button", { name: /Create draft and choose a slot/ }).click();
    await page.waitForTimeout(1500);
    await expect(page.getByText(meetingTitle)).toBeVisible();
    await page
      .locator(".MuiCard-root")
      .filter({ hasText: meetingTitle })
      .getByRole("link", { name: /Details/ })
      .first()
      .click();
    await expect(page.getByText(meetingTitle)).toBeVisible();
  });

  await check("get slots and schedule", async () => {
    await page.getByRole("button", { name: /Find available slots/ }).click();
    await page.waitForTimeout(1500);
    const slotRoot = page.getByLabel("Suggested time").locator("..");
    const opts = slotRoot.locator("option");
    const count = await opts.count();
    if (count === 0) throw new Error("no suggested slots returned");
    const slotSelect = slotRoot.locator("select");
    const firstValue = await opts.first().getAttribute("value");
    if (!firstValue) throw new Error("first slot has no value");
    await slotSelect.selectOption(firstValue);
    await page.getByRole("button", { name: /Schedule/ }).click();
    await page.waitForTimeout(1000);
    await expect(page.getByText(/SCHEDULED/)).toBeVisible();
  });

  await check("add notes", async () => {
    await page.locator("textarea").fill("TODO: Review E2E plan");
    await page.getByRole("button", { name: /Save notes and extract tasks/ }).click();
    await page.waitForTimeout(1000);
    await expect(page.getByText(/Saved notes:/)).toBeVisible();
  });

  await check("task appears", async () => {
    await page.goto("/tasks");
    await expect(page.getByText("Tasks")).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(page.getByText(/Review E2E plan/)).toBeVisible();
  });

  await check("dashboard numbers", async () => {
    await page.goto("/dashboard");
    await expect(page.getByText("Dashboard")).toBeVisible();
    await page.waitForTimeout(1000);
    await expect(page.getByText(/Upcoming Meetings/)).toBeVisible();
    await expect(page.getByText(/Your Tasks/)).toBeVisible();
    await expect(page.getByText(/Accept Rate/)).toBeVisible();
  });

  console.log("");
  console.log("ITEM                                   STATUS");
  console.log("-------------------------------------------");
  for (const r of results) {
    console.log(r.item.padEnd(38) + r.status);
  }
  console.log(
    `TOTAL: ${results.length} | PASS: ${results.filter((r) => r.status === "PASS").length} | FAIL: ${results.filter(
      (r) => r.status === "FAIL"
    ).length}`,
  );
  console.log("");

  const failed = results.filter((r) => r.status === "FAIL");
  if (failed.length > 0) {
    throw new Error(`FLOW FAILED: ${failed.map((r) => r.item).join(", ")}`);
  }
});

