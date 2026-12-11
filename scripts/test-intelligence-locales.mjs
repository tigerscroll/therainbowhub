import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { intelligenceText } from "../lib/intelligenceCopy.ts";
import { intelligenceEntryCopy, intelligenceGameCopy } from "../lib/intelligenceGameCopy.ts";
import { intelligenceEditions } from "../lib/intelligenceLocales/index.ts";
import { getLocalizedIntelligenceCareer } from "../lib/intelligenceLocales/career.ts";
import { getIntelligencePath, localizedIntelligenceLocales } from "../lib/intelligenceRoutes.ts";

const base = new URL(process.env.INTELLIGENCE_TEST_URL ?? "http://127.0.0.1:3217");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});

try {
  await Promise.all(localizedIntelligenceLocales.map(async locale => {
    const { copy: landing } = intelligenceEditions[locale];
    const { copy, questions, result } = getLocalizedIntelligenceCareer(locale);
    const total = questions.length;
    const missed = new Set([1, 2, 3, 5, 6, 7]);
    const score = total - missed.size;
    const ui = intelligenceGameCopy[locale];
    const width = ["it", "nl", "ar", "pt"].includes(locale) ? 320 : 390;
    const page = await browser.newPage({viewport: {width, height: 660}, isMobile: true, hasTouch: true});
    const errors = [];
    let documentRequests = 0;
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (request.isNavigationRequest() && request.resourceType() === "document") documentRequests++;
    });
    await page.clock.install();
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const path = getIntelligencePath(locale);
    const campaignUrl = new URL(`${path}?utm_source=demo&fbclid=demo`, base);
    await page.goto(campaignUrl.href);
    const experience = page.locator("[data-intelligence-experience][data-campaign]");
    await experience.getByRole("heading", {name: landing.popupTitle, exact: true}).waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), locale);
    assert.equal(await page.locator("html").getAttribute("dir"), locale === "ar" ? "rtl" : "ltr");
    assert.ok(await experience.getByText(landing.intro, {exact: true}).isVisible());
    assert.ok(await experience.getByText(landing.adNote, {exact: true}).isVisible());
    assert.ok(await experience.getByRole("button", {name: landing.start, exact: true}).isVisible());
    assert.ok(await experience.getByText("🧠", {exact: true}).isVisible());
    assert.equal(await experience.getByRole("heading", {name: copy.title, exact: true}).count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${locale}: landing fits the viewport`);
    const guide = page.locator("[data-intelligence-guide]");
    assert.ok(await guide.evaluate(node => node.getBoundingClientRect().top >= window.innerHeight - 1),
      `${locale}: guide is below the initial viewport`);
    assert.ok(await guide.evaluate(node => node.querySelectorAll("h3").length >= 5));
    assert.ok((await page.title()).includes(copy.title));
    assert.equal(await page.locator('link[rel="canonical"]').evaluate(node => new URL(node.href).pathname), path);
    for (const other of ["en", ...localizedIntelligenceLocales]) {
      assert.equal(await page.locator(`link[rel="alternate"][hreflang="${other}"]`).evaluate(node => new URL(node.href).pathname), getIntelligencePath(other));
    }

    const routeAt = marker => {
      const url = new URL(campaignUrl);
      url.searchParams.set("iqStep", marker);
      return url.href;
    };
    async function reward(name, marker) {
      const navigated = page.waitForURL(routeAt(marker), {waitUntil: "domcontentloaded"});
      await experience.getByRole("button", {name, exact: true}).evaluate(button => button.click());
      await experience.getByRole("button", {disabled: true}).waitFor();
      await page.clock.fastForward(600);
      await navigated;
    }

    const entry = intelligenceEntryCopy[locale];
    const gate = experience.locator("[data-intelligence-entry]");
    await reward(landing.start, "entry-two");
    await gate.getByRole("heading", {name: entry.two, exact: true}).waitFor();
    assert.ok(await gate.getByText(intelligenceText(entry.progress, {count: 1, total: 3}), {exact: true}).isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${locale}: entry prompt fits the viewport`);
    await reward(entry.watch, "entry-one");
    await gate.getByRole("heading", {name: entry.one, exact: true}).waitFor();
    assert.ok(await gate.getByText(intelligenceText(entry.progress, {count: 2, total: 3}), {exact: true}).isVisible());
    await reward(entry.final, "questions");
    const questionScreen = experience.locator("[data-intelligence-question]");
    for (const [index, item] of questions.entries()) {
      await questionScreen.getByText(intelligenceText(copy.question, {number:index + 1, total}), {exact:true}).waitFor();
      await questionScreen.getByRole("heading", {name:item.presentation.question, exact:true}).waitFor();
      if (locale === "ar" && item.presentation.display) {
        assert.equal(await questionScreen.locator("p[dir=ltr]").textContent(), item.presentation.display);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${locale}: question ${index + 1} fits the viewport`);
      assert.deepEqual(await questionScreen.getByRole("button").allTextContents(), item.choices.map(choice => choice.label));
      const chosen = item.choices.find(choice => choice.id === (missed.has(index) ? "a3" : "a1"));
      await questionScreen.getByRole("button", {name:chosen.label, exact:true}).evaluate(button => button.click());
      await page.clock.fastForward(520);
    }
    await page.waitForURL(routeAt("prepare"));
    await experience.getByRole("heading", {name:ui.calculating, exact:true}).waitFor();
    await page.clock.fastForward(4250);
    await reward(copy.finalResults, "results");
    await experience.getByRole("heading", {name:intelligenceText(copy.score, {score, total}), exact:true}).waitFor();
    assert.equal(await experience.locator("[data-intelligence-job-match]").textContent(), intelligenceText(result.jobMatch, {job: result.areas.numerical.job}));
    assert.ok((await experience.locator("[data-intelligence-skill-breakdown]").textContent()).includes(`${result.areas.numerical.label}: 4/4`));
    if (locale === "ar") {
      assert.equal(await experience.locator("h2 bdi[dir=ltr]").textContent(), `${score} / ${total}`);
    }
    const review = experience.getByRole("list", {name:copy.quickReview, exact:true}).getByRole("listitem");
    assert.equal(await review.count(), 16);
    for (const [index, item] of questions.entries()) {
      const row = review.nth(index);
      assert.equal(await row.getAttribute("data-correct"), String(!missed.has(index)));
      const correct = item.choices.find(choice => choice.id === "a1").label;
      assert.equal(await row.locator(":scope > strong").textContent(), item.prompt);
      assert.equal(await row.locator("p").nth(1).textContent(), `${copy.correctAnswer} ${correct}`);
      assert.equal(await row.locator("p").nth(2).textContent(), `${result.why} ${item.explanation}`);
    }
    assert.equal(documentRequests, 1, "the campaign quiz stays in the original document");

    await page.goto(new URL(path, base).href);
    await page.locator("[data-popup-resolved]").waitFor();
    assert.equal(await experience.count(), 0);
    assert.ok(await page.getByRole("heading", {name: copy.title, exact: true}).isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${locale}: public title fits the viewport`);
    assert.equal(await page.getByText(copy.adNote, {exact: true}).count(), 0);
    await page.getByRole("button", {name: landing.start, exact: true}).click();
    await page.getByText(intelligenceText(copy.question, {number: 1, total}), {exact: true}).waitFor();
    assert.equal(await page.locator("[data-intelligence-question] button").count(), 3);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`${locale}: 16 questions, job result and answer review, unchanged popup, reward gates and locale metadata passed`);
  }));
} finally {
  await browser.close();
}
