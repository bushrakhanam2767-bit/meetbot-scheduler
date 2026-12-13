import { test, expect } from "@playwright/test";

const EMAIL = "manager@meetbot.dev";
const PASSWORD = "Demo@12345";

test.beforeEach(async ({ page }) => {
  await page.context().clearCookies();
});

test("login", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Dashboard")).toBeVisible();
});

test("add and delete availability", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await page.goto("/availability");
  await expect(page.getByText("Availability")).toBeVisible();

  const beforeCount = await page.locator("button:has-text('Delete')").count();

  await page.locator('label:has-text("Day")').locator("..").click();
  await page.getByRole("option", { name: "Monday" }).click();
  await page.locator('input[type="time"]').nth(0).fill("09:00");
  await page.locator('input[type="time"]').nth(1).fill("12:00");
  await page.getByRole("button", { name: /Add window/ }).click();

  await page.waitForTimeout(1000);
  const afterCount = await page.locator("button:has-text('Delete')").count();
  expect(afterCount).toBeGreaterThan(beforeCount);

  await page.locator("button:has-text('Delete')").last().click();
  await page.waitForTimeout(1000);
  const finalCount = await page.locator("button:has-text('Delete')").count();
  expect(finalCount).toBeLessThan(afterCount);
});

test("create meeting, get slots, schedule, add notes", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await page.goto("/meetings");
  await expect(page.getByText("Meetings")).toBeVisible();
  await page.getByRole("button", { name: /Create meeting/ }).click();

  await page.locator('label:has-text("Title")').locator("..").locator("input").fill("QA Review");
  await page.locator('label:has-text("Duration (minutes)")').locator("..").locator("input").fill("30");

  await page.locator('label:has-text("Participants")').locator("..").click();
  await page.getByRole("option", { name: /Alice/ }).click();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  const rangeStart = tomorrow.toISOString().slice(0, 16);

  const tomorrow2 = new Date();
  tomorrow2.setDate(tomorrow2.getDate() + 1);
  tomorrow2.setHours(17, 0, 0, 0);
  const rangeEnd = tomorrow2.toISOString().slice(0, 16);

  await page.locator('input[type="datetime-local"]').nth(0).fill(rangeStart);
  await page.locator('input[type="datetime-local"]').nth(1).fill(rangeEnd);

  await page.getByRole("button", { name: /Create draft and choose a slot/ }).click();
  await page.waitForTimeout(1000);

  await expect(page.getByText("QA Review")).toBeVisible();
  await page.getByRole("link", { name: /Details/ }).last().click();
  await expect(page.getByText("QA Review")).toBeVisible();

  await page.getByRole("button", { name: /Find available slots/ }).click();
  await page.waitForTimeout(1000);
  const slots = page.locator('label:has-text("Suggested time")').locator("..").locator("option");
  const slotCount = await slots.count();
  expect(slotCount).toBeGreaterThan(0);

  const firstSlotValue = await slots.first().getAttribute("value");
  expect(firstSlotValue).toBeTruthy();
  await page.locator('label:has-text("Suggested time")').locator("..").locator("select").selectOption(firstSlotValue!);
  await page.getByRole("button", { name: /Schedule/ }).click();
  await page.waitForTimeout(1000);

  await expect(page.getByText(/SCHEDULED/)).toBeVisible();

  await page.locator('textarea').fill("Please review the QA plan and update test cases");
  await page.getByRole("button", { name: /Save notes and extract tasks/ }).click();
  await page.waitForTimeout(1000);
  await expect(page.getByText(/Saved notes:/)).toBeVisible();
});

test("change task status", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await page.goto("/tasks");
  await expect(page.getByText("Tasks")).toBeVisible();
  await page.waitForTimeout(1000);

  const statusSelects = page.locator('label:has-text("Status")').locator("..").locator("select");
  const count = await statusSelects.count();
  if (count > 0) {
    await statusSelects.first().selectOption("DONE");
    await page.waitForTimeout(1000);
  }
});

test("dashboard stats", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(EMAIL);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Dashboard")).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.getByText(/Upcoming Meetings/)).toBeVisible();
  await expect(page.getByText(/Your Tasks/)).toBeVisible();
});
