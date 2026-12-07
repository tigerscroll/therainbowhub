import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { intelligenceTest, reasoningQuestions } from "../lib/intelligenceTest.ts";

// Use the local preview with --intelligence-demo. No live ad traffic.
const base = new URL(process.env.INTELLIGENCE_TEST_URL ?? "http://127.0.0.1:3207");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const quest = intelligenceTest.path;

try {
  for (const [width, height] of [[320, 568], [1280, 800]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 400 });
    const starts = [];
    const errors = [];
    page.on("console", msg => { if (msg.text().startsWith("[QuizStart]")) starts.push(msg.text()); });
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const campaignUrl = new URL(quest + "?fbclid=demo&utm_source=demo", base);
    await page.goto(campaignUrl.href);
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.equal(await dialog.getByRole("heading").innerText(), intelligenceTest.title);
    await page.locator("[data-rewarded-gallery][data-popup-resolved]").waitFor();
    assert.equal(await page.locator("[data-gallery-body]").getAttribute("inert"), "");
    assert.equal(await dialog.getByText(intelligenceTest.popup.intro, { exact: true }).count(), 1);
    const note = await dialog.getByText(intelligenceTest.popup.adNote, { exact: true }).boundingBox();
    assert.ok(note.y + note.height <= height && note.y + note.height >= height - 20);
    await page.mouse.click(2, 2);
    assert.equal(starts.length, 0);
    const start = dialog.getByRole("button", {name: intelligenceTest.popup.cta});
    if (width < 400) await start.tap();
    else await start.press("Enter");
    await dialog.getByRole("heading", { name: "Gender", exact: true }).waitFor();
    await dialog.getByRole("button", { name: width < 400 ? "Woman" : "Prefer not to say", exact: true }).click();
    await dialog.getByRole("heading", { name: "Age Range", exact: true }).waitFor();
    await dialog.getByRole("button", { name: width < 400 ? "18–34" : "Prefer not to say", exact: true }).click();
    await dialog.getByRole("heading", { name: "Your Test Is Ready", exact: true }).waitFor();
    assert.equal(await page.locator("[data-gallery-body]").getAttribute("inert"), "");
    await dialog.getByText("One short ad left to start the quiz.", { exact: true }).waitFor();
    await dialog.getByRole("button", { name: "Begin", exact: true }).click();
    await dialog.getByRole("button", { name: /^loading/i }).waitFor();
    assert.equal(await page.locator("[data-gallery-body]").getAttribute("inert"), "");
    await dialog.waitFor({ state: "detached" });
    assert.equal(starts.length, 1, "only the first ad records QuizStart");
    assert.equal(await page.evaluate(() => scrollY), 0);
    const quiz = page.locator("[data-quick-intelligence]");
    for (const [index, item] of reasoningQuestions.entries()) {
      await quiz.getByRole("heading", {name: item.prompt}).waitFor();
      assert.equal(await quiz.locator("progress").getAttribute("value"), String(index));
      assert.equal(await quiz.getByRole("button").count(), 4);
      const answer = index < 6 ? item.correctId : item.choices.find(choice => choice.id !== item.correctId).id;
      await quiz.locator('[data-quick-answer="' + answer + '"]').click();
    }
    await quiz.getByRole("heading", {name: "You scored 6 out of 8"}).waitFor();
    assert.ok(await quiz.getByText("You passed the challenge!").isVisible());
    await quiz.getByText("Review Answers").click();
    assert.equal(await quiz.locator("details li").count(), 8);
    assert.ok(await quiz.getByText(reasoningQuestions.at(-1).explanation).isVisible());
    await quiz.getByRole("button", {name: "Try Again"}).click();
    await quiz.getByText("Question 1 of 8").waitFor();
    assert.equal(starts.length, 1, "answering, results and retry never request another ad");
    assert.equal(page.url(), campaignUrl.href, "the whole test runs on one page");
    await page.goto(new URL(quest + "?fbclid=demo", base).href);
    await page.locator("[data-rewarded-gallery][data-popup-resolved]").waitFor();
    assert.equal(await dialog.count(), 0);
    await quiz.getByRole("heading", {name: reasoningQuestions[0].prompt}).waitFor();
    assert.equal(starts.length, 1);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(quest + " " + width + "px: two rewards, eight questions, scoring, explanations and ad-free retry passed.");
  }

  const firstPaint = await browser.newPage({ viewport: {width: 390, height: 800} });
  await firstPaint.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin !== base.origin || route.request().resourceType() === "script" ? route.abort() : route.continue();
  });
  await firstPaint.goto(new URL(quest + "?fbclid&utm", base).href);
  assert.ok(await firstPaint.getByRole("dialog", {name: intelligenceTest.title}).isVisible());
  assert.equal(await firstPaint.locator("[data-rewarded-gallery]").getAttribute("data-popup-resolved"), null);
  await firstPaint.goto(new URL(quest + "?fbclid", base).href);
  assert.equal(await firstPaint.getByRole("dialog").count(), 0, "fbclid alone does not open the popup on first paint");
  await firstPaint.close();
  console.log(quest + ": popup appears before hydration.");
} finally {
  await browser.close();
}
