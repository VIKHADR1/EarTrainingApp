import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
async function answer(page: Page) {
  await expect(button(page, "Play audio")).toBeVisible();
  await fits(page);
  await button(page, "Play audio").click();
  await expect(button(page, "Playing audio")).toBeVisible();
  await page.keyboard.press("1");
  const submit = button(page, "Submit answer");
  await expect(submit).toBeEnabled({ timeout: 12000 });
  await submit.click();
  await expect(button(page, /Next question|See results/)).toBeVisible();
  await fits(page);
}
test("account, placement, daily practice, all tracks, audio settings and saved progress", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const email = randomUUID() + "@example.test";
  const password = randomUUID();
  await page.goto("/");
  await button(page, "Start Training").first().click();
  await page.getByLabel("Name").fill("Test player");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await button(page, "Create Account").click();
  for (let i = 0; i < 3; i++) await button(page, "Continue").click();
  await button(page, "Start placement").click();
  // Commit a hinted answer to test each placement skill without changing stages.
  for (let i = 0; i < 5; i++) {
    await button(page, "Hint").click();
    await expect(button(page, "Hide hint")).toBeVisible();
    await answer(page);
    await expect(page.getByText("Not quite.")).toBeVisible();
    await button(page, i === 4 ? "See results" : "Next question").click();
  }
  await expect(page.getByRole("heading", { name: "Placement results" })).toBeVisible();
  await button(page, "Finish").click();
  await button(page, "Continue Training").click();
  await expect(page.getByText("What note do you hear?")).toBeVisible();
  await answer(page);
  await button(page, "Exit").click();
  await button(page, "Tracks").click();
  for (const t of [
    "Notes in a Key",
    "Octaves",
    "Intervals",
    "Chords",
    "Progressions",
    "Absolute Pitch",
    "Fine Pitch",
  ]) {
    await button(page, new RegExp("^(Start|Continue) " + t + "$")).click();
    await answer(page);
    await button(page, "Exit").click();
  }
  await button(page, "Progress").click();
  await expect(page.getByText("Skill details")).toBeVisible();
  await fits(page);
  const progress = async () => await (await page.request.get("/api/v1/progress")).json();
  const before = await progress();
  expect(before.history).toHaveLength(13);
  await button(page, "Settings").click();
  const sampled = page.waitForResponse((r) => r.url().includes("/samples/") && r.ok());
  await page.getByLabel("Playback instrument").selectOption("Nylon Guitar");
  await sampled;
  await button(page, "Test playback").click();
  await expect(button(page, "Playing example")).toBeVisible();
  expect(await progress()).toEqual(before);
  await page.getByLabel("Profile name").fill("New name");
  await button(page, "Save settings").click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await button(page, "Sign out").click();
  await button(page, "Sign In").click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await button(page, "Sign In").click();
  await expect(button(page, "Continue Training")).toBeVisible();
  await page.reload();
  await button(page, "Settings").click();
  await expect(page.getByLabel("Profile name")).toHaveValue("New name");
  await button(page, "Overview").click();
  await fits(page);
  await page.screenshot({ path: testInfo.outputPath("overview.png") });
  expect(errors).toEqual([]);
});
test("public preview stays separate", async ({ page }) => {
  await page.goto("/");
  await button(page, "Try an exercise").click();
  for (let i = 0; i < 3; i++) {
    await answer(page);
    await button(page, i === 2 ? "See results" : "Next question").click();
  }
  await button(page, "Finish").click();
  await expect(button(page, "Sign In")).toBeVisible();
});
