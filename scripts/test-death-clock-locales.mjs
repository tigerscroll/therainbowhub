import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { getDeathClockEdition } from "../lib/deathClockCopy.ts";
import { deathClockLocales, getDeathClockPath, localizedDeathClockLocales } from "../lib/deathClockRoutes.ts";
import { intelligenceEditions } from "../lib/intelligenceLocales/index.ts";
import { intelligenceText } from "../lib/intelligenceCopy.ts";

// Run against the static export with --years-demo. Never request live ads.
const base = new URL(process.env.YEARS_TEST_URL ?? "http://127.0.0.1:3220");
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"});
try {
  await Promise.all(localizedDeathClockLocales.map(async locale => {
    const { copy, questions, profiles } = getDeathClockEdition(locale);
    const { copy: controls } = intelligenceEditions[locale];
    const path = getDeathClockPath(locale);
    const page = await browser.newPage({viewport: {width: 320, height: 600}, isMobile: true, hasTouch: true});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.clock.install();
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.goto(new URL(path + "?fbclid=demo&utm_source=demo", base).href);
    const frame = page.locator("[data-death-clock][data-campaign]");
    const landing = frame.locator("[data-years-landing]");
    await landing.getByRole("heading", {name: copy.title, exact: true}).waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), locale);
    assert.equal(await page.locator("html").getAttribute("dir"), locale === "ar" ? "rtl" : "ltr");
    assert.ok((await page.title()).includes(copy.title));
    assert.equal(await page.locator('link[rel="canonical"]').evaluate(node => new URL(node.href).pathname), path);
    for (const other of deathClockLocales) {
      assert.equal(await page.locator(`link[rel="alternate"][hreflang="${other}"]`).evaluate(node => new URL(node.href).pathname), getDeathClockPath(other));
    }
    assert.ok(await landing.getByText(copy.subtitle, {exact: true}).isVisible());
    assert.ok(await page.locator("[data-years-guide]").evaluate(node => node.getBoundingClientRect().top >= window.innerHeight - 1));
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert.ok(await noOverflow(), `${locale}: landing fits a narrow mobile screen`);
    assert.equal(await frame.locator("[data-ad-disclosure]").innerText(), controls.adNote);
    async function reward(label) {
      await frame.getByRole("button", {name: label, exact: true}).evaluate(button => button.click());
      await frame.getByRole("button", {disabled: true}).waitFor();
      await page.clock.fastForward(600);
    }
    await reward(controls.start);
    const question = frame.locator("[data-years-question]");
    for (const [index, entry] of questions.entries()) {
      await question.getByRole("heading", {name: entry.prompt, exact: true}).waitFor();
      assert.equal(await question.locator("progress").getAttribute("value"), String(index + 1));
      assert.ok(await question.getByText(intelligenceText(controls.question, {number: index + 1, total: 10}), {exact: true}).isVisible());
      assert.deepEqual(await question.getByRole("button").allTextContents(), entry.choices.map(choice => choice.label));
      assert.ok(await noOverflow(), `${locale}: question ${index + 1} fits a narrow mobile screen`);
      await question.getByRole("button", {name: entry.choices.find(choice => choice.rhythm === "structured").label, exact: true})
        .evaluate(button => button.click());
      await page.clock.fastForward(520);
    }
    await frame.getByRole("heading", {name: copy.calculating, exact: true}).waitFor();
    assert.ok(await frame.getByRole("status").getByText(copy.phases[0], {exact: true}).isVisible());
    await page.clock.fastForward(4250);
    await frame.getByRole("heading", {name: copy.ready, exact: true}).waitFor();
    await reward(controls.finalResults);
    await frame.getByRole("heading", {name: profiles.structured.age, exact: true}).waitFor();
    assert.ok(await frame.getByRole("heading", {name: profiles.structured.name, exact: true}).isVisible());
    assert.equal(await frame.locator("[data-years-results] > :last-child").innerText(), copy.disclaimer);
    const review = frame.getByRole("list", {name: copy.answers}).getByRole("listitem");
    assert.equal(await review.count(), 10);
    for (const [i, entry] of questions.entries()) {
      assert.equal(await review.nth(i).locator("strong").innerText(), entry.prompt);
      assert.equal(await review.nth(i).locator("p").innerText(), entry.choices.find(choice => choice.rhythm === "structured").label);
    }
    assert.ok(await noOverflow(), `${locale}: results fit a narrow mobile screen`);
    await page.goto(new URL(path, base).href);
    const direct = page.locator("[data-death-clock][data-popup-resolved]");
    await direct.getByRole("heading", {name: copy.title, exact: true}).waitFor();
    assert.equal(await frame.count(), 0);
    assert.equal(await direct.locator("[data-ad-disclosure]").count(), 0);
    await direct.getByRole("button", {name: controls.start, exact: true}).click();
    await direct.getByRole("heading", {name: questions[0].prompt, exact: true}).waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`${locale}: localized route, all 10 answers, results, and both reward gates passed.`);
  }));
} finally {
  await browser.close();
}
