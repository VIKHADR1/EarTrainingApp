import { expect, test } from "@playwright/test";

const identity = { csrf: "test", catalog: [], registrationEnabled: true, settings: null };

test("a tab left idle refreshes the token before sending a single preview request", async ({
  page,
}) => {
  let reads = 0;
  const writes: string[] = [];
  await page.route("**/api/v1/bootstrap", (route) =>
    route.fulfill({ json: { ...identity, csrf: "token-" + ++reads } }),
  );
  await page.route("**/api/v1/preview", (route) => {
    writes.push(route.request().headers()["x-csrf-token"]);
    return route.fulfill({ status: 503 });
  });
  await page.goto("/");
  await expect.poll(() => reads).toBe(1);
  await page.clock.setFixedTime(new Date(Date.now() + 120_000));
  await page.getByRole("button", { name: "Try an exercise" }).first().click();
  await expect.poll(() => writes).toEqual(["token-2"]);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("public pages work during wake-up and signup resumes after connecting", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/v1/bootstrap", async (route) => {
    await gate;
    await route.fulfill({ json: identity });
  });
  await page.goto("/");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Next pitch" }).click();
  await expect(page.getByRole("group", { name: "Pitch player" })).toContainText("293.66 Hz");
  for (const name of ["How it works", "Inside a lesson", "Your daily practice", "Build up to level 12"]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  const minor = page.getByRole("button", { name: /C minor/ });
  await minor.click();
  await expect(minor).toHaveAttribute("aria-pressed", "true");
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Try an exercise" }).first().click();
  await expect(dialog).toContainText("Connecting to Aural");
  await dialog.getByRole("button", { name: "Keep browsing" }).click();
  await page.getByRole("link", { name: "View all tracks" }).click();
  await expect(page.locator(".library .tile")).toHaveCount(7);
  await page.getByRole("button", { name: "Start Training" }).first().click();
  await expect(dialog).toBeVisible();
  release();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(dialog).toHaveCount(0);
});

test("a failed wake-up can be retried without reloading", async ({ page }) => {
  let online = false;
  await page.route("**/api/v1/bootstrap", (route) =>
    online ? route.fulfill({ json: identity }) : route.fulfill({ status: 503 }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Start Training" }).first().click();
  const retry = page.getByRole("button", { name: "Try again", exact: true });
  await expect(retry).toBeVisible({ timeout: 12000 });
  online = true;
  await retry.click();
  await expect(page.getByLabel("Email")).toBeVisible();
});
