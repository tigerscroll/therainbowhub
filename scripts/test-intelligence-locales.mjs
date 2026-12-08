import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { intelligenceText } from "../lib/intelligenceCopy.ts";
import { intelligenceGameCopy, intelligenceQuestionPresentation } from "../lib/intelligenceGameCopy.ts";
import { intelligenceEditions } from "../lib/intelligenceLocales/index.ts";
import { getIntelligencePath, localizedIntelligenceLocales } from "../lib/intelligenceRoutes.ts";
import { intelligenceThirdChoices } from "../lib/intelligenceThirdChoices.ts";

const base = new URL(process.env.INTELLIGENCE_TEST_URL ?? "http://127.0.0.1:3217");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});

try {
  await Promise.all(localizedIntelligenceLocales.map(async locale => {
    const { copy, rounds } = intelligenceEditions[locale];
    const ui = intelligenceGameCopy[locale];
    const width = locale === "it" || locale === "nl" ? 320 : 390;
    const page = await browser.newPage({viewport: {width, height: 660}, isMobile: true, hasTouch: true});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.clock.install();
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const path = getIntelligencePath(locale);
    await page.goto(new URL(`${path}?fbclid=demo&utm_source=demo`, base).href);
    const experience = page.locator("[data-intelligence-experience][data-campaign]");
    await experience.getByRole("heading", {name: copy.title}).waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), locale);
    assert.ok(await experience.getByText(copy.intro, {exact: true}).isVisible());
    assert.ok(await experience.getByText(copy.adNote, {exact: true}).isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${locale}: landing fits the viewport`);
    assert.ok((await page.title()).includes(copy.title));
    assert.equal(await page.locator('link[rel="canonical"]').evaluate(node => new URL(node.href).pathname), path);
    for (const other of ["en", ...localizedIntelligenceLocales]) {
      assert.equal(await page.locator(`link[rel="alternate"][hreflang="${other}"]`).evaluate(node => new URL(node.href).pathname), getIntelligencePath(other));
    }

    async function reward(name) {
      await experience.getByRole("button", {name, exact: true}).evaluate(button => button.click());
      await experience.getByRole("button", {disabled: true}).waitFor();
      await page.clock.fastForward(600);
    }

    await reward(copy.start);
    for (const [roundIndex, {category, questions}] of rounds.entries()) {
      const questionScreen = experience.locator("[data-intelligence-question]");
      const roundLabel = intelligenceText(copy.round, {number: roundIndex + 1, total: rounds.length, category});
      await questionScreen.getByText(intelligenceText(copy.question, {number: 1, total: questions.length}), {exact: true}).waitFor();
      assert.equal(await questionScreen.getByText(roundLabel, {exact: true}).count(), 0);
      for (const [index, [prompt, correct, wrong]] of questions.entries()) {
        const promptLayout = intelligenceQuestionPresentation(prompt, roundIndex);
        if (promptLayout.study) {
          await experience.getByText(promptLayout.study, {exact: true}).waitFor();
          await experience.getByRole("button", {name: ui.ready, exact: true}).evaluate(button => button.click());
          assert.equal(await experience.getByText(promptLayout.study, {exact: true}).count(), 0);
        }
        await experience.getByRole("heading", {name: promptLayout.question, exact: true}).waitFor();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${locale}: round ${roundIndex + 1}, question ${index + 1} fits the viewport`);
        const third = intelligenceThirdChoices[locale][roundIndex][index];
        assert.deepEqual((await experience.getByRole("button").allTextContents()).sort(), [correct, wrong, third].sort());
        const answer = index === roundIndex ? third : correct;
        await experience.getByRole("button", {name: answer, exact: true}).evaluate(button => button.click());
        await page.clock.fastForward(510);
      }
      await experience.getByRole("heading", {name: intelligenceText(copy.score, {score: 9, total: 10}), exact: true}).waitFor();
      await reward(roundIndex < 9 ? copy.nextRound : copy.finalResults);
    }
    await experience.getByRole("heading", {name: intelligenceText(copy.score, {score: 90, total: 100}), exact: true}).waitFor();
    assert.equal(await experience.getByRole("list", {name: copy.scoresByCategory}).getByRole("listitem").count(), 10);
    for (const [i, round] of rounds.entries()) {
      const [prompt, correct] = round.questions[i];
      const wrong = intelligenceThirdChoices[locale][i][i];
      const entry = experience.getByRole("region", {name: intelligenceText(copy.missedCategory, {category: round.category})});
      for (const text of [prompt, `${copy.yourAnswer} ${wrong}`, `${copy.correctAnswer} ${correct}`]) {
        assert.ok(await entry.getByText(text, {exact: true}).isVisible());
      }
    }

    await page.goto(new URL(path, base).href);
    await page.locator("[data-popup-resolved]").waitFor();
    assert.equal(await experience.count(), 0);
    assert.equal(await page.getByText(copy.adNote, {exact: true}).count(), 0);
    await page.getByRole("button", {name: copy.start, exact: true}).click();
    await page.getByText(intelligenceText(copy.question, {number: 1, total: 10}), {exact: true}).waitFor();
    assert.equal(await page.locator("[data-intelligence-question] button").count(), 3);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`${locale}: all 100 questions, landing and checkpoint ads, results, locale metadata and ad-free entry passed`);
  }));
} finally {
  await browser.close();
}
