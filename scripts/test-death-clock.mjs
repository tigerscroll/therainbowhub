import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { clockProfiles, clockRhythms, deathClockRounds, deathClockTest, describeClockRhythm } from "../lib/deathClockTest.ts";

// Run against the static export served with --years-demo. Never request live ads.
const base = new URL(process.env.YEARS_TEST_URL ?? "http://127.0.0.1:3219");
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"});
try {
  const page = await browser.newPage({viewport: {width: 320, height: 600}, isMobile: true, hasTouch: true});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.clock.install();
  await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  const landing = page.locator("[data-years-landing]");
  const frame = page.locator("[data-death-clock]");
  await page.goto(new URL("/years?fbclid=demo&utm_source=meta", base).href);
  await frame.locator("[data-years-landing]").waitFor();
  await page.locator("[data-death-clock][data-campaign]").waitFor();
  assert.equal(await landing.getByRole("heading").innerText(), deathClockTest.title);
  assert.ok(await landing.getByText(deathClockTest.subtitle, {exact: true}).isVisible());
  assert.equal(await landing.getByText(deathClockTest.disclaimer, {exact: true}).count(), 0);
  assert.ok(await landing.getByText("Short ad first, then continue.", {exact: true}).isVisible());
  const assertDark = async () => assert.equal(await frame.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(24, 20, 25)");
  await assertDark();
  assert.equal(await landing.getByRole("button", {name: "Start Test"}).evaluate(node => getComputedStyle(node).backgroundImage),
    "linear-gradient(rgb(188, 52, 76), rgb(163, 36, 60))");

  async function reward(label) {
    await frame.getByRole("button", {name: label, exact: true}).evaluate(button => button.click());
    await frame.getByRole("button", {disabled: true}).waitFor();
    await page.clock.fastForward(600);
  }

  await reward("Start Test");
  const allRhythms = [];
  for (const [roundIndex, round] of deathClockRounds.entries()) {
    const roundRhythms = [];
    for (const [index, row] of round.questions.entries()) {
      await page.getByRole("heading", {name: row[0], exact: true}).waitFor();
      if (index === 0) await assertDark();
      assert.equal(await frame.locator("progress").getAttribute("value"), String(index + 1));
      assert.deepEqual((await frame.getByRole("button").allTextContents()).sort(), row.slice(1).sort());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      const answerIndex = (roundIndex + index) % clockRhythms.length;
      await frame.getByRole("button", {name: row[answerIndex + 1], exact: true}).evaluate(button => button.click());
      await page.clock.fastForward(520);
      roundRhythms.push(clockRhythms[answerIndex]);
    }
    allRhythms.push(...roundRhythms);
    const rhythm = describeClockRhythm(roundRhythms);
    await frame.getByRole("heading", {name: `${clockProfiles[rhythm].label} rhythm`, exact: true}).waitFor();
    await assertDark();
    assert.ok(await frame.getByText(round.feedback[clockRhythms.indexOf(rhythm)], {exact: true}).isVisible());
    assert.ok(await frame.getByText(`Your clock so far: ${clockProfiles[describeClockRhythm(allRhythms)].name}`, {exact: true}).isVisible());
    assert.doesNotMatch(await frame.innerText(), /points|score|\d+\s*\/\s*\d+/i);
    const next = deathClockRounds[roundIndex + 1];
    if (next) assert.ok(await frame.getByText(next.name, {exact: true}).isVisible());
    await reward(next ? "Next Round" : "See My Result");
  }
  await frame.getByRole("heading", {name: clockProfiles[describeClockRhythm(allRhythms)].name, exact: true}).waitFor();
  await assertDark();
  assert.ok(await frame.getByText(deathClockTest.disclaimer, {exact: true}).isVisible());
  assert.equal(await frame.getByRole("list", {name: "Lifestyle patterns by round"}).getByRole("listitem").count(), 10);
  assert.doesNotMatch(await frame.innerText(), /points|score|\d+\s*\/\s*\d+/i);
  await frame.getByRole("button", {name: "Play Again", exact: true}).click();
  await landing.waitFor();
  await assertDark();

  await page.goto(new URL("/years", base).href);
  await page.locator("[data-death-clock][data-popup-resolved]").waitFor();
  assert.equal(await landing.getByText("Short ad first, then continue.", {exact: true}).count(), 0);
  await landing.getByRole("button", {name: "Start Test", exact: true}).click();
  await page.getByRole("heading", {name: deathClockRounds[0].questions[0][0], exact: true}).waitFor();
  assert.deepEqual(errors, []);
  console.log("/years: dark landing and game screens, ten score-free checkpoints, profile, mocked ads and replay passed.");
} finally {
  await browser.close();
}
