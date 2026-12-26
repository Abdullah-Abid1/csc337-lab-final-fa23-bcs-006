import { expect, test } from "@playwright/test";

test("student1 logs in, creates a booking and sees it in the list", async ({ page }) => {
  // Unique slot so the test never hits the 409 "time slot overlaps" rule.
  const day = String(1 + (Date.now() % 28)).padStart(2, "0");
  const date = `2027-03-${day}`;

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/); // middleware redirect

  await page.getByLabel("Username").fill("student1");
  await page.getByLabel("Password").fill("pass1234");
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();

  await page.getByLabel("Study room").selectOption("room-4");
  await page.getByLabel("Date").fill(date);
  await page.getByLabel("Start time").fill("13:00");
  await page.getByLabel("End time").fill("14:00");
  await page.getByRole("button", { name: "Book room" }).click();

  const item = page.getByTestId("booking-item").filter({ hasText: `${date} · 13:00–14:00` });
  await expect(item).toBeVisible();
  await expect(item).toContainText("Study Room 04");
  await expect(item).toContainText("pending"); // confirmed by the API, no longer optimistic

  // Same slot again -> API returns 409, message shown and optimistic row rolled back.
  await page.getByRole("button", { name: "Book room" }).click();
  await expect(page.getByTestId("api-error")).toContainText("Time slot overlaps");
  await expect(item).toHaveCount(1);

  await expect(page.getByText("FA23-BCS-006")).toBeVisible(); // footer
});
