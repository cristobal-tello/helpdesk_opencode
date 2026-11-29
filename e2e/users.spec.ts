import { test, expect, type Page } from "@playwright/test";

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@helpdesk.com";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "password1234!";

async function loginAsAdmin(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(ADMIN_EMAIL);
  await page.getByLabel("Password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("/");
}

/** Users are rendered as list items, one per row, with name and e-mail. */
function userRow(page: Page, email: string) {
  return page.getByRole("listitem").filter({ hasText: email });
}

test("admin manages a user through the full CRUD happy path", async ({ page }) => {
  // Unique values keep row and button locators unambiguous across runs.
  const stamp = Date.now();
  const name = `E2E User ${stamp}`;
  const email = `e2e.${stamp}@example.com`;
  const updatedName = `${name} Updated`;
  const updatedEmail = `e2e.updated.${stamp}@example.com`;
  const password = "password1234!";

  await loginAsAdmin(page);
  await page.getByRole("link", { name: "Users" }).click();
  await expect(page).toHaveURL("/users");

  // READ — the seeded users are listed.
  await test.step("read: the users page lists existing users", async () => {
    await expect(userRow(page, ADMIN_EMAIL)).toBeVisible();
  });

  // CREATE — new users are always agents; the password stays blank on edits.
  await test.step("create: add a new agent", async () => {
    await page.getByRole("button", { name: "Add user" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Email address", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Create user" }).click();

    await expect(page.getByRole("dialog")).toBeHidden();
    const row = userRow(page, email);
    await expect(row).toBeVisible();
    await expect(row).toContainText(name);
    await expect(row).toContainText("agent");
  });

  // UPDATE — change name and e-mail, leave password empty to keep it.
  await test.step("update: edit name and email while keeping the password", async () => {
    await page.getByRole("button", { name: `Edit ${name}` }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill(updatedName);
    await page.getByLabel("Email address", { exact: true }).fill(updatedEmail);
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(page.getByRole("dialog")).toBeHidden();
    const row = userRow(page, updatedEmail);
    await expect(row).toBeVisible();
    await expect(row).toContainText(updatedName);
    await expect(userRow(page, email)).toHaveCount(0);
  });

  // DELETE — confirm the dialog and verify the row disappears.
  await test.step("delete: remove the user", async () => {
    await page.getByRole("button", { name: `Delete ${updatedName}` }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog")).toContainText(updatedName);

    await page.getByRole("button", { name: "Delete user", exact: true }).click();

    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(userRow(page, updatedEmail)).toHaveCount(0);
    await expect(userRow(page, updatedName)).toHaveCount(0);
  });
});
