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
  await page.getByLabel(/I confirm that I am an adult/).check();
  await page.getByLabel(/I agree to the/).check();
  await button(page, "Create Account").click();
  for (let i = 0; i < 3; i++) await button(page, "Continue").click();
  await button(page, "Start placement").click();
  // Commit a hinted answer to test each placement skill without changing stages.
  for (let i = 0; i < 10; i++) {
    await button(page, "Hint").click();
    await expect(button(page, "Hide hint")).toBeVisible();
    await answer(page);
    await expect(page.getByText("Not quite.")).toBeVisible();
    await button(page, i === 9 ? "See results" : "Next question").click();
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
  await button(page, "Overview").click();
  await expect(page.getByRole("heading", { name: "Recent tracks" })).toBeVisible();
  await expect(page.locator(".recent h3")).toHaveText([
    "Fine Pitch",
    "Absolute Pitch",
    "Progressions",
  ]);
  await button(page, "Progress").click();
  await expect(page.getByText("Skill details")).toBeVisible();
  await fits(page);
  const progress = async () => await (await page.request.get("/api/v1/progress")).json();
  const before = await progress();
  expect(before.history).toHaveLength(18);
  await button(page, "Settings").click();
  const sampled = page.waitForResponse((r) => r.url().includes("/samples/") && r.ok());
  await page.getByLabel("Playback instrument").selectOption("Nylon Guitar");
  await sampled;
  await button(page, "Test playback").click();
  await expect(button(page, "Playing example")).toBeVisible();
  expect(await progress()).toEqual(before);
  await page.getByLabel("Drum accompaniment").check();
  await button(page, "Dark mode").click();
  await button(page, "Save settings").click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await page.locator("header [aria-label='View profile']").click();
  await fits(page);
  await page.getByLabel("Display name").fill("New name");
  const handle = "music_" + randomUUID().slice(0, 8);
  await page.getByLabel("Username").fill(handle);
  await page.getByLabel("About me").fill("Playing guitar");
  await page.getByLabel("Choose photo").setInputFiles("public/listener.png");
  await expect(button(page, "Remove photo")).toBeVisible();
  await button(page, "Save profile").click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await button(page, "Sign out").click();
  await button(page, "Sign In").click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await button(page, "Sign In").click();
  await expect(button(page, "Continue Training")).toBeVisible();
  await page.reload();
  await button(page, "Settings").click();
  await expect(page.getByLabel("Drum accompaniment")).toBeChecked();
  await expect(page.getByLabel("Playback instrument")).toHaveValue("Nylon Guitar");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await button(page, "Edit profile & password").click();
  await expect(page.getByLabel("Display name")).toHaveValue("New name");
  await expect(page.getByLabel("Username")).toHaveValue(handle);
  await expect(page.locator("header .portrait img")).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("profile.png"),
    animations: "disabled",
    fullPage: true,
  });
  await button(page, "Remove photo").click();
  await button(page, "Save profile").click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await expect(page.locator("header .portrait img")).toHaveCount(0);
  await button(page, "Progress").click();
  await button(page, "7 days").click();
  await expect(page.locator(".track-plot li")).toHaveCount(7);
  await expect(button(page, "Fix My Weaknesses")).toHaveCount(0);
  await page.screenshot({
    path: testInfo.outputPath("progress.png"),
    animations: "disabled",
    fullPage: true,
  });
  await button(page, "Overview").click();
  await fits(page);
  await expect(page.locator(".goal-dial")).toHaveCSS("box-shadow", "none");
  await page.screenshot({
    path: testInfo.outputPath("overview.png"),
    animations: "disabled",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
test("public preview stays separate", async ({ page }) => {
  await page.goto("/");
  await button(page, "Try an exercise").first().click();
  for (let i = 0; i < 3; i++) {
    await answer(page);
    await button(page, i === 2 ? "See results" : "Next question").click();
  }
  await button(page, "Finish").click();
  await expect(button(page, "Sign In")).toBeVisible();
});
test("legal information and essential-only cookie notice are reachable", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Cookie notice" })).toBeVisible();
  await expect(page.getByText(/No analytics, advertising, or third-party embeds/)).toBeVisible();
  await button(page, "Dismiss cookie notice").click();
  await expect(page.getByRole("region", { name: "Cookie notice" })).toHaveCount(0);

  for (const [label, heading] of [
    ["Privacy Notice", "Privacy Notice"],
    ["Terms of Use", "Terms of Use"],
    ["Cookie Policy", "Cookie Policy"],
    ["Accessibility", "Accessibility"],
  ]) {
    await page.getByRole("link", { name: label, exact: true }).last().click();
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }
});
test("pitch player, color theme and reduced motion work together", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("/");
  const player = page.getByRole("group", { name: "Pitch player" });
  await expect(player).toContainText("261.63 Hz");
  await button(page, "Next pitch").click();
  await expect(player).toContainText("293.66 Hz");
  await expect(button(page, "Stop playback")).toBeVisible();
  await button(page, "Previous pitch").click();
  await expect(player).toContainText("261.63 Hz");
  await player.getByLabel("Preview instrument").selectOption("Electric Piano");
  await button(page, "Play F♯4").click();
  await expect(player).toContainText("369.99 Hz");
  await button(page, "Play F♯4").press("k");
  await expect(player).toContainText("523.25 Hz");
  await button(page, "Mute piano").click();
  await button(page, "Unmute piano").click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await button(page, "Toggle color theme").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator(".cans img")).toHaveJSProperty("complete", true);
  expect(
    await page.locator(".cans img").evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(400);
  await expect(page.locator(".cans img")).toHaveCSS("animation-iteration-count", "1");
  await fits(page);
  await page.getByRole("link", { name: "View all tracks" }).click();
  await expect(page.locator(".library .tile")).toHaveCount(7);
  await fits(page);
});
