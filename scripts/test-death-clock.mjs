import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { clockProfiles, deathClockQuestions, deathClockTest } from "../lib/deathClockTest.ts";

// Run against the static export served with --years-demo. Never request live ads.
const base = new URL(process.env.YEARS_TEST_URL ?? "http://127.0.0.1:3219");
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"});
try {
  const reference = await browser.newPage({viewport: {width: 320, height: 600}, isMobile: true});
  await reference.route("**/*", route => new URL(route.request().url()).origin === base.origin && route.request().resourceType() !== "script"
    ? route.continue() : route.abort());
  await reference.goto(new URL("/years-left", base).href);
  const background = node => {
    const css = getComputedStyle(node);
    // CSS optimization can serialize a zero gradient coordinate as 0px or 0%.
    return [css.backgroundImage.replace(/at 50% 0(?:px|%)/g, "at 50% 0"), css.backgroundSize];
  };
  const referenceBackground = await reference.locator(".quiz-engine__landing").evaluate(background);
  assert.match(referenceBackground[0], /linear-gradient\(rgb\(255, 250, 240\), rgb\(238, 231, 217\)\)/);
  await reference.close();

  const page = await browser.newPage({viewport: {width: 320, height: 600}, isMobile: true, hasTouch: true});
  const errors = [];
  let documentRequests = 0;
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.isNavigationRequest() && request.resourceType() === "document") documentRequests++;
  });
  await page.clock.install();
  await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  await page.addInitScript(() => {
    let slot;
    const listeners = new Map();
    const service = {
      addEventListener: (event, handler) => listeners.set(event, handler),
      removeEventListener: (event, handler) => {
        if (listeners.get(event) === handler) listeners.delete(event);
      },
    };
    const emit = (event, details) => listeners.get(event)?.({slot, ...details});
    window.yearsAdTest = {requests: 0, emit};
    window.googletag = {
      cmd: {push: callback => callback()},
      enums: {OutOfPageFormat: {REWARDED: "rewarded"}},
      pubads: () => service,
      defineOutOfPageSlot: () => ({addService() {}}),
      destroySlots: () => true,
      display: activeSlot => {
        slot = activeSlot;
        window.yearsAdTest.requests++;
        emit("rewardedSlotReady", {makeRewardedVisible: () => true});
      },
    };
  });
  const requests = () => page.evaluate(() => window.yearsAdTest.requests);
  const signal = event => page.evaluate(name => window.yearsAdTest.emit(name), event);
  const landing = page.locator("[data-years-landing]");
  const frame = page.locator("[data-death-clock]");
  const disclosure = frame.locator("[data-ad-disclosure]");
  await page.goto(new URL("/years?fbclid=demo&utm_source=meta", base).href);
  await page.locator("[data-death-clock][data-campaign]").waitFor();
  assert.equal(await landing.getByRole("heading").innerText(), deathClockTest.title);
  assert.ok(await landing.getByText(deathClockTest.subtitle, {exact: true}).isVisible());
  assert.equal(await disclosure.innerText(), "Short ad first, then continue.");
  assert.ok(await page.getByRole("heading", {name: "About the Death Clock Test"}).evaluate(node => node.getBoundingClientRect().top >= window.innerHeight - 1));
  const assertMatchingBackground = async () => assert.deepEqual(await frame.evaluate(background), referenceBackground);
  await assertMatchingBackground();
  assert.deepEqual(await page.locator("[data-years-guide]").evaluate(background), referenceBackground);
  const start = landing.getByRole("button", {name: "Start Test", exact: true});
  assert.equal(await start.evaluate(node => getComputedStyle(node).minBlockSize), "86px");
  assert.equal(await requests(), 0);
  await start.tap();
  await frame.getByRole("button", {name: /^loading/i}).waitFor();
  await signal("rewardedSlotGranted");
  assert.ok(await landing.isVisible(), "a grant alone does not start the quiz");
  await signal("rewardedSlotClosed");

  const question = frame.locator("[data-years-question]");
  for (const [index, row] of deathClockQuestions.entries()) {
    await question.getByRole("heading", {name: row.prompt, exact: true}).waitFor();
    assert.equal(await frame.locator("progress").getAttribute("value"), String(index + 1));
    assert.equal(await frame.locator("[data-progress-fill]").evaluate(fill => fill.style.inlineSize), `${(index + 1) * 10}%`);
    assert.deepEqual(await question.getByRole("button").allTextContents(), row.choices.map(choice => choice.label));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.equal(await disclosure.count(), 0);
    const label = row.choices.find(choice => choice.rhythm === "structured").label;
    const choice = question.getByRole("button", {name: label, exact: true});
    if (index === 0) {
      await choice.tap();
      const selected = question.locator("button[data-answer-selected]");
      assert.equal(await selected.getAttribute("aria-pressed"), "true");
      assert.deepEqual(await selected.evaluate(node => ({
        background: getComputedStyle(node).backgroundColor,
        labelColor: getComputedStyle(node.querySelector("span")).color,
        indicator: getComputedStyle(node, "::after").backgroundColor,
      })), {background: "rgb(243, 225, 190)", labelColor: "rgb(33, 29, 26)", indicator: "rgb(137, 89, 31)"},
      "the cream theme has a readable selection with a brass indicator");
      assert.ok(await selected.getByText(label, {exact: true}).isVisible());
    } else {
      await choice.evaluate(button => button.click());
    }
    await page.clock.fastForward(520);
  }

  const prepare = frame.locator("[data-years-prepare]");
  await prepare.getByRole("heading", {name: "Calculating years left…", exact: true}).waitFor();
  assert.equal(await requests(), 1, "no ads are requested between questions or during preparation");
  await assertMatchingBackground();
  assert.equal(await prepare.getByText(deathClockTest.disclaimer, {exact: true}).count(), 0);
  assert.ok(await prepare.getByRole("status").getByText("Winding up the clock…", {exact: true}).isVisible());
  const seeResults = prepare.getByRole("button", {name: "See Results", exact: true});
  assert.equal(await seeResults.count(), 0);
  await prepare.getByRole("button", {name: "Tap the hourglass for a spark", exact: true}).tap();
  assert.ok(await prepare.getByText("✦", {exact: true}).isVisible());
  await page.clock.fastForward(1400);
  await prepare.getByRole("status").getByText("Counting your snoozes, routines and curveballs…", {exact: true}).waitFor();
  await page.clock.fastForward(1400);
  await prepare.getByRole("status").getByText("Giving the hourglass one last shake…", {exact: true}).waitFor();
  await page.clock.fastForward(1450);
  await prepare.getByRole("heading", {name: "Your Clock Is Ready", exact: true}).waitFor();
  assert.ok(await disclosure.isVisible());
  await seeResults.tap();
  await frame.getByRole("button", {name: /^loading/i}).waitFor();
  assert.equal(await requests(), 2);
  await signal("rewardedSlotGranted");
  assert.ok(await prepare.isVisible(), "a grant alone does not show the results");
  await signal("rewardedSlotClosed");

  await frame.getByRole("heading", {name: `${clockProfiles.structured.gameAge} years old`, exact: true}).waitFor();
  assert.ok(await frame.getByRole("heading", {name: clockProfiles.structured.name, exact: true}).isVisible());
  assert.ok(await frame.getByText("For-fun age estimate", {exact: true}).isVisible());
  const lastResultLine = frame.locator("[data-years-results] > :last-child");
  assert.equal(await lastResultLine.innerText(), deathClockTest.disclaimer);
  await assertMatchingBackground();
  const review = frame.getByRole("list", {name: "Your Answers"}).getByRole("listitem");
  assert.equal(await review.count(), 10);
  for (const [index, row] of deathClockQuestions.entries()) {
    assert.ok(await review.nth(index).getByText(row.prompt, {exact: true}).isVisible());
    assert.ok(await review.nth(index).getByText(row.choices.find(choice => choice.rhythm === "structured").label, {exact: true}).isVisible());
  }
  assert.doesNotMatch(await frame.innerText(), /correct answer|your score|\d+\s*\/\s*\d+/i);
  assert.equal(documentRequests, 1, "start, all answers and the reveal use the same document");
  await frame.getByRole("button", {name: "Play Again", exact: true}).click();
  await start.waitFor();
  await page.goto(new URL("/years", base).href);
  await page.locator("[data-death-clock][data-popup-resolved]").waitFor();
  assert.equal(await disclosure.count(), 0);
  await start.tap();
  await question.getByText("Question 1 of 10", {exact: true}).waitFor();
  assert.equal(await requests(), 0, "direct visits don't request an ad at Start");
  assert.deepEqual(errors, []);

  const desktop = await browser.newPage({viewport: {width: 1280, height: 800}});
  await desktop.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  await desktop.goto(new URL("/years", base).href);
  await desktop.locator("[data-death-clock][data-popup-resolved]").getByRole("button", {name: "Start Test"}).click();
  const desktopAnswer = desktop.locator("[data-years-question]").getByRole("button").first();
  await desktopAnswer.hover();
  await desktop.mouse.down();
  await desktop.locator("button[data-answer-pressed]").waitFor();
  assert.equal(await desktopAnswer.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(243, 225, 190)",
    "desktop hover does not override the warm pressed colour");
  await desktop.mouse.up();
  await desktop.getByText("Question 2 of 10", {exact: true}).waitFor();
  await desktop.close();
  console.log("/years: mobile layout, 10 questions, interactive reveal, answer review and two campaign ads passed.");
} finally {
  await browser.close();
}
