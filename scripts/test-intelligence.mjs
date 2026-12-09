import assert from "node:assert/strict";
import { chromium, devices, webkit } from "playwright-core";
import { intelligenceTest } from "../lib/intelligenceTest.ts";
import { englishIntelligenceEdition, englishIntelligenceCopy as enCopy, intelligenceText } from "../lib/intelligenceCopy.ts";
import { intelligenceGameCopy, intelligenceQuestionPresentation } from "../lib/intelligenceGameCopy.ts";
import { puzzleChoices } from "../lib/intelligenceRounds.ts";
import { intelligenceThirdChoices } from "../lib/intelligenceThirdChoices.ts";

// Use the local preview with --intelligence-demo. No live ad traffic.
const base = new URL(process.env.INTELLIGENCE_TEST_URL ?? "http://127.0.0.1:3207");
const iphone = process.argv.includes("--iphone");
const browser = iphone ? await webkit.launch() : await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const quest = intelligenceTest.path;
const missed = new Set([0, 60]);

async function assertAdNoteAtBottom(button, notice) {
  assert.equal(await button.getAttribute("aria-describedby"), await notice.getAttribute("id"));
  await notice.page().waitForFunction(() => window.scrollY === 0);
  const box = await notice.boundingBox();
  const buttonBox = await button.boundingBox();
  assert.ok(box.y > buttonBox.y + buttonBox.height, "the disclosure follows the button");
  assert.ok(Math.abs(notice.page().viewportSize().height - box.y - box.height) <= 16, "the ad notice sits at the bottom of the screen");
  assert.equal(await notice.evaluate(node => getComputedStyle(node).fontSize), "12px");
}

async function assertPageScrollUnlocked(experience) {
  assert.deepEqual(await experience.evaluate(node => [node, document.documentElement, document.body].map(element => {
    const {position, overflowY} = getComputedStyle(element);
    return [position === "fixed", !["visible", "auto", "scroll"].includes(overflowY)];
  })), [[false, false], [false, false], [false, false]]);
}

async function assertTopAligned(screen, message) {
  assert.ok(await screen.evaluate(node => {
    const frame = node.parentElement;
    const gap = node.getBoundingClientRect().top - frame.getBoundingClientRect().top;
    return Math.abs(gap - parseFloat(getComputedStyle(frame).paddingTop)) < 1;
  }), message);
}

async function assertFooterBelowFold(page) {
  const footer = page.locator(".site-footer");
  assert.ok(await footer.isVisible(), "the footer remains rendered");
  const {top, height, scroll} = await footer.evaluate(node => ({top: node.getBoundingClientRect().top, height: window.innerHeight, scroll: window.scrollY}));
  assert.ok(top >= height - 1, `the footer starts below the first screen (top: ${top}, viewport: ${height}, scroll: ${scroll})`);
}

async function assertGuideBelowFold(page) {
  assert.ok(await page.locator("[data-intelligence-guide]").evaluate(node =>
    node.getBoundingClientRect().top >= window.innerHeight - 1
  ), "no part of the quiz guide is visible before the user scrolls");
}

try {
  for (const [width, height] of iphone ? [[390, 664]] : [[320, 568], [1280, 800]]) {
    const touch = width < 400;
    const page = await browser.newPage({ ...(iphone ? devices["iPhone 13"] : {}), viewport: { width, height }, hasTouch: touch, isMobile: touch });
    await page.clock.install();
    const starts = [];
    let documentRequests = 0;
    page.on("request", request => {
      if (request.isNavigationRequest() && request.resourceType() === "document") documentRequests++;
    });
    const errors = [];
    page.on("console", msg => { if (msg.text().startsWith("[QuizStart]")) starts.push(msg.text()); });
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.addInitScript(() => {
      const listeners = new Map();
      const service = { addEventListener: (name, fn) => listeners.set(name, fn) };
      let slot;
      const emit = (name, detail) => listeners.get(name)?.({slot, ...detail});
      window.intelligenceAdTest = { requests: 0, shows: 0, noFill: false, slots: [], emit };
      window.googletag = {
        cmd: { push: fn => fn() },
        enums: { OutOfPageFormat: { REWARDED: "rewarded" } },
        pubads: () => service,
        defineOutOfPageSlot: (path, format) => {
          window.intelligenceAdTest.slots.push([path, format]);
          return { addService() {} };
        },
        destroySlots: () => true,
        display: requested => {
          slot = requested;
          window.intelligenceAdTest.requests++;
          if (window.intelligenceAdTest.noFill) emit("slotRenderEnded", {isEmpty: true});
          else emit("rewardedSlotReady", {makeRewardedVisible() { window.intelligenceAdTest.shows++; return true; }});
        },
      };
    });
    const campaignUrl = new URL(quest + "?fbclid=demo&utm_source=demo", base);
    await page.goto(campaignUrl.href);
    const experience = page.locator("[data-intelligence-experience][data-campaign]");
    await experience.waitFor();
    assert.equal(await experience.getByRole("heading").innerText(), intelligenceTest.popup.title);
    await assertPageScrollUnlocked(experience);
    assert.equal(await experience.evaluate(node => getComputedStyle(node).alignItems), "center");
    await assertFooterBelowFold(page);
    await assertGuideBelowFold(page);
    const guideHeading = page.getByRole("heading", {name: "How to play", exact: true});
    await guideHeading.scrollIntoViewIfNeeded();
    assert.ok(await guideHeading.evaluate(node => window.scrollY > 0 && node.getBoundingClientRect().top < window.innerHeight));
    await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
    await assertGuideBelowFold(page);
    assert.deepEqual(await experience.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.backgroundColor, css.backdropFilter];
    }), ["rgb(255, 255, 255)", "none"]);
    assert.equal(await experience.getByText(intelligenceTest.popup.intro, { exact: true }).count(), 1);
    if (touch) await page.touchscreen.tap(2, 2);
    else await page.mouse.click(2, 2);
    const mockRequests = () => page.evaluate(() => window.intelligenceAdTest.requests);
    const signal = name => page.evaluate(event => window.intelligenceAdTest.emit(event), name);
    const landingHeading = experience.getByRole("heading", {name: intelligenceTest.popup.title, exact: true});
    const titleFits = await landingHeading.evaluate(heading => {
      const range = document.createRange();
      range.selectNodeContents(heading.lastElementChild);
      return range.getClientRects().length === 1 && range.getBoundingClientRect().width <= heading.clientWidth;
    });
    assert.ok(titleFits, "the English title fits on one line without overflowing");
    const start = experience.getByRole("button", {name: intelligenceTest.popup.cta});
    const loading = experience.getByRole("button", {name: /^loading/i});
    await assertAdNoteAtBottom(start, experience.getByText(intelligenceTest.popup.adNote, {exact: true}));
    assert.equal(await mockRequests(), 0, "taps outside the landing card do not request an ad");
    assert.equal(starts.length, 0);

    await page.evaluate(() => { window.intelligenceAdTest.noFill = true; });
    if (touch) await landingHeading.tap();
    else await landingHeading.click();
    await experience.getByRole("status").filter({hasText: "No ad is available"}).waitFor();
    assert.equal(await mockRequests(), 1, "the title inside the landing card requests one ad");
    assert.ok(await landingHeading.isVisible());
    await page.evaluate(() => { window.intelligenceAdTest.noFill = false; });
    const card = experience.locator("[data-intelligence-landing]");
    assert.deepEqual(await card.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.getPropertyValue("user-select") || css.getPropertyValue("-webkit-user-select"), css.getPropertyValue("-webkit-tap-highlight-color")];
    }), ["none", "rgba(0, 0, 0, 0)"]);
    const position = { x: 24, y: 18 };
    if (touch) await card.tap({position});
    else await card.click({position});
    await loading.waitFor();
    assert.equal(await mockRequests(), 2, "blank space inside the landing card requests one ad");
    await signal("rewardedSlotClosed");
    await start.waitFor();
    assert.ok(await landingHeading.isVisible(), "closing early does not start the test");

    if (touch) await start.tap();
    else await start.press("Enter");
    await loading.waitFor();
    await signal("rewardedSlotGranted");
    assert.ok(await landingHeading.isVisible(), "grant alone does not start the test before close");
    await signal("rewardedSlotClosed");
    const routeAt = marker => {
      const url = new URL(campaignUrl);
      if (marker) url.searchParams.set("iqStep", marker);
      return url.href;
    };
    const questionScreen = experience.locator("[data-intelligence-question]");
    let answered = 0;
    for (const [roundIndex, round] of englishIntelligenceEdition.rounds.entries()) {
      const position = roundIndex + 1;
      const requestsBeforeRound = await mockRequests();
      await page.waitForURL(routeAt(`r${position}`));
      await questionScreen.waitFor();
      assert.equal(await questionScreen.getByText(intelligenceText(enCopy.round, {
        number: position, total: 10, category: round.category,
      }), {exact: true}).count(), 0, "the question screen has no round-and-topic heading");
      for (const [questionIndex, puzzle] of round.questions.entries()) {
        await questionScreen.getByText(intelligenceText(enCopy.question, {
          number: questionIndex + 1, total: round.questions.length,
        }), {exact: true}).waitFor();
        const presentation = intelligenceQuestionPresentation(puzzle[0], roundIndex);
        if (presentation.study) {
          await questionScreen.getByRole("heading", {name: intelligenceGameCopy.en.memorise}).waitFor();
          await questionScreen.getByRole("button", {name: intelligenceGameCopy.en.ready}).evaluate(button => button.click());
        }
        const questionHeading = questionScreen.getByRole("heading", {name: presentation.question, exact: true});
        await questionHeading.waitFor();
        if (answered === 0) {
          await assertPageScrollUnlocked(experience);
          await assertTopAligned(questionScreen, "questions remain top-aligned after Start");
          await page.clock.runFor(250); // Let scroll restoration and the next animation frame finish.
          await page.waitForFunction(() => window.scrollY === 0);
          await assertFooterBelowFold(page);
          await assertGuideBelowFold(page);
          assert.deepEqual(await questionHeading.evaluate(node => [node === document.activeElement, getComputedStyle(node).outlineStyle]), [true, "none"]);
          if (!touch) {
            await page.keyboard.press("Tab");
            assert.equal(await experience.getByRole("button").first().evaluate(node => node === document.activeElement && getComputedStyle(node).outlineStyle), "solid");
          }
        }
        assert.equal(await experience.locator("progress").getAttribute("value"), String(questionIndex + 1));
        assert.equal(await experience.locator("[data-progress-fill]").evaluate(fill => fill.style.inlineSize), `${(questionIndex + 1) * 10}%`);
        const choices = puzzleChoices(puzzle, roundIndex, questionIndex, intelligenceThirdChoices.en[roundIndex][questionIndex]);
        assert.deepEqual(await questionScreen.getByRole("button").allTextContents(), choices.map(choice => choice.label));
        assert.equal(await experience.getByText(enCopy.adNote, {exact: true}).count(), 0);
        const picked = choices.find(choice => choice.id === (missed.has(answered) ? "a3" : "a1"));
        const choose = questionScreen.getByRole("button", {name: picked.label, exact: true});
        if (answered === 0 && touch) await choose.tap();
        else if (answered === 1 && !touch) await choose.press("Space");
        else await choose.evaluate(button => button.click());
        if (answered <= 1) {
          const selected = questionScreen.locator("button[data-answer-selected]");
          assert.equal(await selected.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(225, 234, 247)", "right and wrong choices have the same highlight");
          assert.equal(await selected.getAttribute("aria-pressed"), "true");
        }
        await page.clock.fastForward(520);
        answered++;
      }
      await page.waitForURL(routeAt(`r${position}-complete`));
      assert.equal(await mockRequests(), requestsBeforeRound, "no ads are requested between questions");
      const checkpoint = experience.locator("[data-intelligence-checkpoint]");
      const expectedScore = roundIndex === 0 || roundIndex === 6 ? 9 : 10;
      await checkpoint.getByRole("heading", {name: `You scored ${expectedScore} out of 10`, exact: true}).waitFor();
      const milestones = checkpoint.locator("[data-checkpoint-milestones]");
      assert.equal(await milestones.locator("span").count(), 10);
      assert.equal(await milestones.locator("[data-completed]").count(), position, "the track counts completed rounds, not correct answers");
      assert.equal(await milestones.locator("span").nth(roundIndex).getAttribute("data-current"), "true");
      assert.equal(await experience.locator("[data-intelligence-results]").count(), 0);
      await assertTopAligned(checkpoint, "the checkpoint opens at the top");
      await assertGuideBelowFold(page);
      const watch = checkpoint.getByRole("button", {name: position === 10 ? enCopy.finalResults : enCopy.nextRound, exact: true});
      if (position === 1 || position === 10) {
        assert.equal(await watch.evaluate(node => getComputedStyle(node).animationName !== "none"), position === 1,
          "only the Next Round button pulses");
      }
      await assertAdNoteAtBottom(watch, experience.getByText(enCopy.adNote, {exact: true}));
      if (position === 1) {
        await page.evaluate(() => { window.intelligenceAdTest.noFill = true; });
        await watch.click();
        await experience.getByRole("status").filter({hasText: "No ad is available"}).waitFor();
        assert.equal(page.url(), routeAt("r1-complete"));
        await page.evaluate(() => { window.intelligenceAdTest.noFill = false; });
      }
      await watch.evaluate(button => button.click());
      await loading.waitFor();
      await signal("rewardedSlotGranted");
      assert.ok(await checkpoint.isVisible(), "the checkpoint stays until the reward closes");
      await signal("rewardedSlotClosed");
      await page.waitForURL(routeAt(position === 10 ? "results" : `r${position + 1}`));
    }
    assert.equal(answered, 100);
    await experience.getByRole("heading", {name: "You scored 98 out of 100", exact: true}).waitFor();
    assert.equal(documentRequests, 1, "Start, all 100 questions, checkpoints and results keep the original document");
    const categories = experience.getByRole("list", {name: enCopy.scoresByCategory}).getByRole("listitem");
    assert.equal(await categories.count(), 10);
    assert.ok(await experience.getByRole("heading", {name: "Incorrect answers (2)", exact: true}).isVisible());
    for (const [index, round] of englishIntelligenceEdition.rounds.entries()) {
      const isMissed = index === 0 || index === 6;
      assert.ok(await categories.filter({hasText: round.category}).getByText(isMissed ? "9/10" : "10/10", {exact: true}).isVisible());
      if (!isMissed) continue;
      const [prompt, correct] = round.questions[0];
      const review = experience.getByRole("region", {name: `${round.category} missed answers`});
      assert.ok(await review.getByText(prompt, {exact: true}).isVisible());
      assert.ok(await review.getByText(`Your answer: ${intelligenceThirdChoices.en[index][0]}`, {exact: true}).isVisible());
      assert.ok(await review.getByText(`Correct answer: ${correct}`, {exact: true}).isVisible());
    }
    assert.equal(starts.length, 1, "only the Start ad records QuizStart");
    await Promise.all([page.waitForURL(routeAt(null)), experience.getByRole("button", {name: intelligenceGameCopy.en.replay, exact: true}).click()]);
    await start.waitFor();
    assert.equal(documentRequests, 1, "replay keeps the original document");
    await page.goto(new URL(quest + "?fbclid=demo", base).href);
    const quiz = page.locator("[data-intelligence-experience][data-popup-resolved]");
    await quiz.waitFor();
    assert.equal(await experience.count(), 0);
    assert.ok(await quiz.getByRole("heading", {name: intelligenceTest.title, exact: true}).isVisible());
    assert.equal(await quiz.getByText(intelligenceTest.popup.adNote, {exact: true}).count(), 0);
    await quiz.getByRole("button", {name: intelligenceTest.popup.cta}).click();
    await quiz.getByText("Question 1 of 10", {exact: true}).waitFor();
    assert.equal(await quiz.getByRole("button").count(), 3);
    assert.equal(await mockRequests(), 0);
    assert.equal(documentRequests, 2, "organic Start also keeps the original document");
    await quiz.locator("[data-intelligence-question]").getByRole("button").first().evaluate(button => button.click());
    await page.clock.fastForward(520);
    await quiz.getByText("Question 2 of 10", {exact: true}).waitFor();
    await page.reload();
    await quiz.getByText("Question 2 of 10", {exact: true}).waitFor();
    assert.equal(documentRequests, 3, "a manual reload restores the exact question even though its round shares one URL");
    assert.deepEqual(errors, []);
    await page.close();
    console.log(quest + " " + width + "px: 10 rounds and 100 questions, no-refresh navigation, session recovery, bottom disclosure, ad gates and scoring passed.");
  }

  const firstPaint = await browser.newPage({ viewport: {width: 390, height: 200} });
  await firstPaint.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin !== base.origin || route.request().resourceType() === "script" ? route.abort() : route.continue();
  });
  await firstPaint.goto(new URL(quest + "?fbclid&utm", base).href);
  const frame = firstPaint.locator("[data-intelligence-experience]");
  assert.ok(await frame.getByRole("heading", {name: intelligenceTest.popup.title, exact: true}).isVisible());
  assert.equal(await frame.getAttribute("data-popup-resolved"), null);
  assert.equal(await firstPaint.locator("html").getAttribute("data-nurse-popup"), "");
  await assertPageScrollUnlocked(frame);
  await assertFooterBelowFold(firstPaint);
  await firstPaint.mouse.move(195, 100);
  await firstPaint.mouse.wheel(0, 120);
  await firstPaint.waitForFunction(() => window.scrollY > 0);
  await firstPaint.locator(".site-footer").scrollIntoViewIfNeeded();
  assert.ok(await firstPaint.locator(".site-footer").evaluate(node => node.getBoundingClientRect().top < window.innerHeight));
  await firstPaint.goto(new URL(quest + "?fbclid", base).href);
  assert.equal(await firstPaint.locator("html").getAttribute("data-nurse-popup"), null, "fbclid alone does not activate the campaign on first paint");
  assert.ok(await frame.getByRole("heading", {name: intelligenceTest.title, exact: true}).isVisible());
  await assertPageScrollUnlocked(frame);
  await firstPaint.close();
  console.log(quest + ": campaign landing appears before hydration and can scroll on a short screen.");
} finally {
  await browser.close();
}
