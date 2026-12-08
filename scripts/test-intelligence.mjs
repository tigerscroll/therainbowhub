import assert from "node:assert/strict";
import { chromium, devices, webkit } from "playwright-core";
import { intelligenceTest } from "../lib/intelligenceTest.ts";
import { intelligenceRounds } from "../lib/intelligenceRounds.ts";
import { intelligenceGameCopy, intelligenceQuestionPresentation } from "../lib/intelligenceGameCopy.ts";
import { intelligenceThirdChoices } from "../lib/intelligenceThirdChoices.ts";

// Use the local preview with --intelligence-demo. No live ad traffic.
const base = new URL(process.env.INTELLIGENCE_TEST_URL ?? "http://127.0.0.1:3207");
const iphone = process.argv.includes("--iphone");
const browser = iphone ? await webkit.launch() : await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const quest = intelligenceTest.path;
const missesAt = round => round === 0 ? [0, 3] : [round];
const wrongPick = (round, index, wrong) => (round + index) % 2 === 0 ? intelligenceThirdChoices.en[round][index] : wrong;

async function assertAdNoteUnderButton(button, notice) {
  assert.equal(await button.getAttribute("aria-describedby"), await notice.getAttribute("id"));
  const gap = await notice.evaluate(node => {
    const previous = node.previousElementSibling;
    return node.getBoundingClientRect().top - previous.getBoundingClientRect().bottom;
  });
  assert.ok(gap >= 16 && gap <= 20, "the ad notice stays just below the button throughout the pulse");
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

try {
  for (const [width, height] of iphone ? [[390, 664]] : [[320, 568], [1280, 800]]) {
    const touch = width < 400;
    const page = await browser.newPage({ ...(iphone ? devices["iPhone 13"] : {}), viewport: { width, height }, hasTouch: touch, isMobile: touch });
    await page.clock.install();
    const starts = [];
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
    assert.equal(await experience.getByRole("heading").innerText(), intelligenceTest.title);
    await assertPageScrollUnlocked(experience);
    assert.equal(await experience.evaluate(node => getComputedStyle(node).alignItems), "center");
    await assertFooterBelowFold(page);
    assert.deepEqual(await experience.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.backgroundColor, css.backdropFilter];
    }), ["rgb(255, 255, 255)", "none"]);
    assert.equal(await experience.getByText(intelligenceTest.popup.intro, { exact: true }).count(), 1);
    if (touch) await page.touchscreen.tap(2, 2);
    else await page.mouse.click(2, 2);
    const mockRequests = () => page.evaluate(() => window.intelligenceAdTest.requests);
    const signal = name => page.evaluate(event => window.intelligenceAdTest.emit(event), name);
    const landingHeading = experience.getByRole("heading", {name: intelligenceTest.title, exact: true});
    const titleFits = await landingHeading.evaluate(heading => {
      const range = document.createRange();
      range.selectNodeContents(heading);
      return range.getClientRects().length === 1 && range.getBoundingClientRect().width <= heading.clientWidth;
    });
    assert.ok(titleFits, "the English title fits on one line without overflowing");
    const start = experience.getByRole("button", {name: intelligenceTest.popup.cta});
    const loading = experience.getByRole("button", {name: /^loading/i});
    await assertAdNoteUnderButton(start, experience.getByText(intelligenceTest.popup.adNote, {exact: true}));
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
    let requests = 3;
    assert.equal(await mockRequests(), requests);
    for (const [roundIndex, round] of intelligenceRounds.entries()) {
      const questionScreen = experience.locator("[data-intelligence-question]");
      const roundLabel = `Round ${roundIndex + 1} of 10 · ${round.category}`;
      await questionScreen.getByText("Question 1 of 10", {exact: true}).waitFor();
      assert.equal(await questionScreen.getByText(roundLabel, {exact: true}).count(), 0);
      for (const [questionIndex, [prompt, correct, distractor]] of round.questions.entries()) {
        const presentation = intelligenceQuestionPresentation(prompt, roundIndex);
        if (presentation.study) {
          await experience.getByText(presentation.study, {exact: true}).waitFor();
          await experience.getByRole("button", {name: intelligenceGameCopy.en.ready, exact: true}).click();
          assert.equal(await experience.getByText(presentation.study, {exact: true}).count(), 0);
        }
        const questionHeading = experience.getByRole("heading", {name: presentation.question, exact: true});
        await questionHeading.waitFor();
        if (roundIndex === 0 && questionIndex === 0) {
          await assertPageScrollUnlocked(experience);
          await assertTopAligned(questionScreen, "the question starts at the top of the frame, inside its padding");
          await assertFooterBelowFold(page);
          assert.deepEqual(await questionHeading.evaluate(node => [node === document.activeElement, getComputedStyle(node).outlineStyle]), [true, "none"]);
          if (!touch) {
            await page.keyboard.press("Tab");
            assert.equal(await experience.getByRole("button").first().evaluate(node => node === document.activeElement && getComputedStyle(node).outlineStyle), "solid");
          }
        }
        assert.equal(await experience.locator("progress").getAttribute("value"), String(questionIndex + 1));
        assert.equal(await experience.locator("[data-progress-fill]").evaluate(fill => fill.style.inlineSize), `${(questionIndex + 1) * 10}%`);
        const options = experience.getByRole("button");
        assert.equal(await options.count(), 3);
        if (questionIndex === 0) {
          for (const option of await options.all()) assert.ok((await option.boundingBox()).height >= 58);
        }
        assert.equal(await experience.getByText(intelligenceTest.popup.adNote, {exact: true}).count(), 0);
        const missed = missesAt(roundIndex).includes(questionIndex);
        const choice = experience.getByRole("button", {name: missed ? wrongPick(roundIndex, questionIndex, distractor) : correct, exact: true});
        const neutralPressColor = "rgb(241, 242, 244)";
        const expectedFeedbackColor = missed ? "rgb(255, 240, 243)" : "rgb(222, 243, 229)";
        const nextQuestion = round.questions[questionIndex + 1];
        const reusedLabel = nextQuestion?.slice(1).find(label => label === correct || label === distractor);
        const oldButton = reusedLabel ? await experience.getByRole("button", {name: reusedLabel, exact: true}).elementHandle() : null;
        const pressedColor = () => choice.evaluate(button => getComputedStyle(button).backgroundColor);
        if (touch && (questionIndex === 0 || reusedLabel)) {
          const pointer = { pointerId: 1, pointerType: "touch", button: 0, isPrimary: true };
          await choice.dispatchEvent("pointerdown", pointer);
          assert.equal(await pressedColor(), neutralPressColor);
          if (questionIndex === 0) {
            await choice.dispatchEvent("pointerup", pointer);
            await choice.dispatchEvent("lostpointercapture", pointer);
            await choice.dispatchEvent("pointerleave", pointer);
            assert.equal(await pressedColor(), neutralPressColor, "touch release stays neutral until selection");
            await page.clock.fastForward(150);
          } else {
            await choice.dispatchEvent("pointercancel", pointer);
          }
          assert.equal(await pressedColor(), "rgb(255, 255, 255)");
        }
        if (touch) await choice.tap();
        else if (questionIndex === 0 && roundIndex === 1) {
          await choice.focus();
          await page.keyboard.down("Space");
          assert.equal(await pressedColor(), neutralPressColor);
          await page.keyboard.up("Space");
        } else if (questionIndex === 0) {
          await choice.hover();
          assert.equal(await pressedColor(), "rgb(252, 252, 253)");
          await page.mouse.down();
          assert.equal(await pressedColor(), neutralPressColor);
          await page.mouse.up();
        } else await choice.click();
        if (roundIndex <= 1 && questionIndex === 0) {
          assert.deepEqual(await choice.evaluate(button => ({
            selected: button.dataset.answerSelected,
            color: getComputedStyle(button).backgroundColor,
            disabled: button.parentElement.querySelectorAll("button:disabled").length,
          })), {selected: "true", color: expectedFeedbackColor, disabled: 3});
          await page.clock.runFor(200);
          assert.ok(await questionHeading.isVisible());
          assert.equal(await pressedColor(), expectedFeedbackColor);
        }
        await page.clock.fastForward(500);
        if (oldButton) {
          await experience.getByText(`Question ${questionIndex + 2} of 10`, {exact: true}).waitFor();
          assert.equal(await oldButton.evaluate(button => button.isConnected), false, "a repeated answer label must get a fresh button");
          if (touch && !intelligenceQuestionPresentation(nextQuestion[0], roundIndex).study) {
            for (const button of await experience.getByRole("button").all()) {
              assert.equal(await button.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(255, 255, 255)", "the next question must not inherit tap highlighting");
              assert.equal(await button.getAttribute("data-answer-pressed"), null);
              assert.equal(await button.getAttribute("data-answer-selected"), null);
            }
          }
          await oldButton.dispose();
        }
      }
      const score = experience.getByRole("heading", {name: `You scored ${10 - missesAt(roundIndex).length} out of 10`, exact: true});
      await score.waitFor();
      const checkpoint = experience.locator("[data-intelligence-checkpoint]");
      assert.ok(await checkpoint.getByText(roundLabel, {exact: true}).isVisible());
      await assertTopAligned(checkpoint, "the round score starts at the top of the frame");
      if (roundIndex < 9) assert.ok(await experience.getByText(intelligenceRounds[roundIndex + 1].category, {exact: true}).isVisible());
      assert.equal(await mockRequests(), requests, "the ad is not requested until the player chooses it");
      const watch = experience.getByRole("button", {name: roundIndex < 9 ? "Next Round" : "Final Results", exact: true});
      assert.equal(await experience.getByRole("button").count(), 1, "there is no shortcut around the checkpoint");
      const checkpointNote = experience.getByText(intelligenceTest.popup.adNote, {exact: true});
      await assertAdNoteUnderButton(watch, checkpointNote);
      if (roundIndex === 0) {
        await page.evaluate(() => { window.intelligenceAdTest.noFill = true; });
        await watch.click();
        requests++;
        await experience.getByRole("status").filter({hasText: "No ad is available"}).waitFor();
        assert.ok(await score.isVisible());
        await page.evaluate(() => { window.intelligenceAdTest.noFill = false; });
        await watch.click();
        requests++;
        await experience.getByRole("button", {name: /^loading/i}).waitFor();
        await signal("rewardedSlotClosed");
        await experience.getByRole("status").filter({hasText: "No reward was earned"}).waitFor();
        assert.ok(await score.isVisible(), "closing early leaves the earned round score visible");
      }
      await watch.click();
      requests++;
      await experience.getByRole("button", {name: /^loading/i}).waitFor();
      await signal("rewardedSlotGranted");
      assert.ok(await score.isVisible(), "grant alone must not advance before close");
      await signal("rewardedSlotClosed");
      await score.waitFor({state: "detached"});
    }
    await experience.getByRole("heading", {name: "You scored 89 out of 100", exact: true}).waitFor();
    const categories = experience.getByRole("list", {name: "Scores by category"}).getByRole("listitem");
    assert.equal(await categories.count(), 10);
    assert.ok(await experience.getByRole("heading", {name: "Incorrect answers (11)", exact: true}).isVisible());
    for (const [roundIndex, round] of intelligenceRounds.entries()) {
      const expected = missesAt(roundIndex);
      assert.ok(await categories.filter({hasText: round.category}).getByText(`${10 - expected.length}/10`, {exact: true}).isVisible());
      const review = experience.getByRole("region", {name: `${round.category} missed answers`});
      assert.equal(await review.getByRole("listitem").count(), expected.length);
      for (const index of expected) {
        const [prompt, correct, wrong] = round.questions[index];
        const entry = review.getByRole("listitem").filter({hasText: prompt});
        assert.equal(await entry.getAttribute("value"), String(index + 1));
        assert.ok(await entry.getByText(`Your answer: ${wrongPick(roundIndex, index, wrong)}`, {exact: true}).isVisible());
        assert.ok(await entry.getByText(`Correct answer: ${correct}`, {exact: true}).isVisible());
      }
    }
    assert.equal(await experience.getByText(intelligenceRounds[0].questions[1][0], {exact: true}).count(), 0, "correct answers are not listed as mistakes");
    await experience.getByRole("region", {name: `${intelligenceRounds.at(-1).category} missed answers`}).scrollIntoViewIfNeeded();
    assert.equal(await mockRequests(), 15, "eleven rewards plus the intentional no-fill and early-close attempts");
    assert.deepEqual(await page.evaluate(() => [...new Set(window.intelligenceAdTest.slots.map(slot => slot.join("|")))]), ["/22677279144/rewarded|rewarded"]);
    assert.ok(await experience.getByRole("button", {name: intelligenceGameCopy.en.replay, exact: true}).isVisible());
    assert.equal(await experience.getByText(intelligenceTest.popup.adNote, {exact: true}).count(), 0);
    assert.equal(starts.length, 1, "only the first ad records QuizStart");
    assert.equal(page.url(), campaignUrl.href, "the whole test runs on one page");
    await experience.getByRole("button", {name: intelligenceGameCopy.en.replay, exact: true}).click();
    await experience.getByRole("button", {name: intelligenceTest.popup.cta}).waitFor();
    assert.equal(await mockRequests(), 15, "replay shows the landing without requesting an ad");
    await page.goto(new URL(quest + "?fbclid=demo", base).href);
    const quiz = page.locator("[data-intelligence-experience][data-popup-resolved]");
    await quiz.waitFor();
    assert.equal(await experience.count(), 0);
    assert.equal(await quiz.getByText(intelligenceTest.popup.adNote, {exact: true}).count(), 0);
    await quiz.getByRole("button", {name: intelligenceTest.popup.cta}).click();
    await quiz.getByText("Question 1 of 10", {exact: true}).waitFor();
    assert.equal(await quiz.getByRole("button").count(), 3);
    assert.equal(await mockRequests(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(quest + " " + width + "px: ten rounds, three options, study, ad gating, scores, review, replay and ad-free entry passed.");
  }

  const firstPaint = await browser.newPage({ viewport: {width: 390, height: 200} });
  await firstPaint.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin !== base.origin || route.request().resourceType() === "script" ? route.abort() : route.continue();
  });
  await firstPaint.goto(new URL(quest + "?fbclid&utm", base).href);
  const frame = firstPaint.locator("[data-intelligence-experience]");
  assert.ok(await frame.getByRole("heading", {name: intelligenceTest.title}).isVisible());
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
  await assertPageScrollUnlocked(frame);
  await firstPaint.close();
  console.log(quest + ": campaign landing appears before hydration and can scroll on a short screen.");
} finally {
  await browser.close();
}
