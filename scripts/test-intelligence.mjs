import assert from "node:assert/strict";
import { chromium, devices, webkit } from "playwright-core";
import { intelligenceTest, reasoningQuestions } from "../lib/intelligenceTest.ts";
import { intelligenceRounds } from "../lib/intelligenceRounds.ts";

// Use the local preview with --intelligence-demo. No live ad traffic.
const base = new URL(process.env.INTELLIGENCE_TEST_URL ?? "http://127.0.0.1:3207");
const iphone = process.argv.includes("--iphone");
const browser = iphone ? await webkit.launch() : await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const quest = intelligenceTest.path;
const missesAt = round => round === 0 ? [0, 3] : [round];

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
      window.intelligenceAdTest = { requests: 0, shows: 0, noFill: false, emit };
      window.googletag = {
        cmd: { push: fn => fn() },
        enums: { OutOfPageFormat: { REWARDED: "rewarded" } },
        pubads: () => service,
        defineOutOfPageSlot: () => ({ addService() {} }),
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
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.equal(await dialog.getByRole("heading").innerText(), intelligenceTest.title);
    await page.locator("[data-rewarded-gallery][data-popup-resolved]").waitFor();
    assert.equal(await page.locator("[data-gallery-body]").getAttribute("inert"), "");
    assert.equal(await page.locator("[data-gallery-body]").isVisible(), false);
    assert.deepEqual(await dialog.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.backgroundColor, css.backdropFilter];
    }), ["rgb(255, 250, 249)", "none"]);
    assert.equal(await dialog.getByText(intelligenceTest.popup.intro, { exact: true }).count(), 1);
    const note = await dialog.getByText(intelligenceTest.popup.adNote, { exact: true }).boundingBox();
    assert.ok(note.y + note.height <= height && note.y + note.height >= height - 20);
    if (touch) await page.touchscreen.tap(2, 2);
    else await page.mouse.click(2, 2);
    const mockRequests = () => page.evaluate(() => window.intelligenceAdTest.requests);
    const signal = name => page.evaluate(event => window.intelligenceAdTest.emit(event), name);
    const landingHeading = dialog.getByRole("heading", {name: intelligenceTest.title, exact: true});
    const start = dialog.getByRole("button", {name: intelligenceTest.popup.cta});
    const loading = dialog.getByRole("button", {name: /^loading/i});
    assert.equal(await mockRequests(), 0, "taps outside the landing card do not request an ad");
    assert.equal(starts.length, 0);

    await page.evaluate(() => { window.intelligenceAdTest.noFill = true; });
    if (touch) await landingHeading.tap();
    else await landingHeading.click();
    await dialog.getByRole("status").filter({hasText: "No ad is available"}).waitFor();
    assert.equal(await mockRequests(), 1, "the title inside the landing card requests one ad");
    assert.ok(await landingHeading.isVisible());
    await page.evaluate(() => { window.intelligenceAdTest.noFill = false; });
    const card = dialog.locator("[data-article-popup-card]");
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
      await dialog.getByText(`Round ${roundIndex + 1} of 10 · ${round.category}`, {exact: true}).waitFor();
      for (const [questionIndex, [prompt, correct, distractor]] of round.questions.entries()) {
        const questionHeading = dialog.getByRole("heading", {name: prompt, exact: true});
        await questionHeading.waitFor();
        if (roundIndex === 0 && questionIndex === 0) {
          assert.deepEqual(await questionHeading.evaluate(node => [node === document.activeElement, getComputedStyle(node).outlineStyle]), [true, "none"]);
          if (!touch) {
            await page.keyboard.press("Tab");
            assert.equal(await dialog.getByRole("button").first().evaluate(node => node === document.activeElement && getComputedStyle(node).outlineStyle), "solid");
          }
        }
        assert.equal(await dialog.locator("progress").getAttribute("value"), String(questionIndex + 1));
        assert.equal(await dialog.locator("[data-progress-fill]").evaluate(fill => fill.style.inlineSize), `${(questionIndex + 1) * 10}%`);
        const options = dialog.getByRole("button");
        assert.equal(await options.count(), 2);
        if (questionIndex === 0) {
          for (const option of await options.all()) assert.ok((await option.boundingBox()).height >= 58);
        }
        assert.equal(await dialog.getByText(intelligenceTest.popup.adNote, {exact: true}).count(), 0);
        const choice = dialog.getByRole("button", {name: missesAt(roundIndex).includes(questionIndex) ? distractor : correct, exact: true});
        const nextQuestion = round.questions[questionIndex + 1];
        const reusedLabel = nextQuestion?.slice(1).find(label => label === correct || label === distractor);
        const oldButton = reusedLabel ? await dialog.getByRole("button", {name: reusedLabel, exact: true}).elementHandle() : null;
        const pressedColor = () => choice.evaluate(button => getComputedStyle(button).backgroundColor);
        if (touch && (questionIndex === 0 || reusedLabel)) {
          const pointer = { pointerId: 1, pointerType: "touch", button: 0, isPrimary: true };
          await choice.dispatchEvent("pointerdown", pointer);
          assert.equal(await pressedColor(), "rgb(222, 243, 229)");
          if (questionIndex === 0) {
            await choice.dispatchEvent("pointerup", pointer);
            await choice.dispatchEvent("lostpointercapture", pointer);
            await choice.dispatchEvent("pointerleave", pointer);
            assert.equal(await pressedColor(), "rgb(222, 243, 229)", "touch release cannot flash white before selection");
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
          assert.equal(await pressedColor(), "rgb(222, 243, 229)");
          await page.keyboard.up("Space");
        } else if (questionIndex === 0) {
          await choice.hover();
          assert.equal(await pressedColor(), "rgb(251, 238, 240)");
          await page.mouse.down();
          assert.equal(await pressedColor(), "rgb(222, 243, 229)");
          await page.mouse.up();
        } else await choice.click();
        assert.equal(await choice.getAttribute("data-answer-selected"), "true");
        assert.equal(await pressedColor(), "rgb(222, 243, 229)");
        assert.equal(await dialog.getByRole("button", {disabled: true}).count(), 2);
        if (roundIndex === 0 && questionIndex === 0) {
          await page.clock.runFor(200);
          assert.ok(await dialog.getByRole("heading", {name: prompt, exact: true}).isVisible());
          assert.equal(await pressedColor(), "rgb(222, 243, 229)");
        }
        await page.clock.fastForward(500);
        if (oldButton) {
          await dialog.getByRole("heading", {name: nextQuestion[0], exact: true}).waitFor();
          assert.equal(await oldButton.evaluate(button => button.isConnected), false, "a repeated answer label must get a fresh button");
          if (touch) {
            for (const button of await dialog.getByRole("button").all()) {
              assert.equal(await button.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(255, 255, 255)", "the next question must not inherit tap highlighting");
              assert.equal(await button.getAttribute("data-answer-pressed"), null);
              assert.equal(await button.getAttribute("data-answer-selected"), null);
            }
          }
          await oldButton.dispose();
        }
      }
      const score = dialog.getByRole("heading", {name: `You scored ${10 - missesAt(roundIndex).length} out of 10`, exact: true});
      await score.waitFor();
      if (roundIndex < 9) assert.ok(await dialog.getByText(`Up next: ${intelligenceRounds[roundIndex + 1].category}.`, {exact: true}).isVisible());
      assert.equal(await mockRequests(), requests, "the ad is not requested until the player chooses it");
      const watch = dialog.getByRole("button", {name: roundIndex < 9 ? "Next Round" : "Final Results", exact: true});
      assert.equal(await dialog.getByRole("button").count(), 1, "there is no shortcut around the checkpoint");
      const checkpointNote = dialog.getByText(intelligenceTest.popup.adNote, {exact: true});
      assert.equal(await checkpointNote.getAttribute("id"), await watch.getAttribute("aria-describedby"));
      const footer = await checkpointNote.boundingBox();
      assert.ok(footer.y + footer.height <= height && footer.y + footer.height >= height - 20, "the notice sits at the bottom of the screen");
      if (roundIndex === 0) {
        await page.evaluate(() => { window.intelligenceAdTest.noFill = true; });
        await watch.click();
        requests++;
        await dialog.getByRole("status").filter({hasText: "No ad is available"}).waitFor();
        assert.ok(await score.isVisible());
        await page.evaluate(() => { window.intelligenceAdTest.noFill = false; });
        await watch.click();
        requests++;
        await dialog.getByRole("button", {name: /^loading/i}).waitFor();
        await signal("rewardedSlotClosed");
        await dialog.getByRole("status").filter({hasText: "No reward was earned"}).waitFor();
        assert.ok(await score.isVisible(), "closing early leaves the earned round score visible");
      }
      await watch.click();
      requests++;
      await dialog.getByRole("button", {name: /^loading/i}).waitFor();
      await signal("rewardedSlotGranted");
      assert.ok(await score.isVisible(), "grant alone must not advance before close");
      await signal("rewardedSlotClosed");
      await score.waitFor({state: "detached"});
    }
    await dialog.getByRole("heading", {name: "You scored 89 out of 100", exact: true}).waitFor();
    const categories = dialog.getByRole("list", {name: "Scores by category"}).getByRole("listitem");
    assert.equal(await categories.count(), 10);
    assert.ok(await dialog.getByRole("heading", {name: "Incorrect answers (11)", exact: true}).isVisible());
    for (const [roundIndex, round] of intelligenceRounds.entries()) {
      const expected = missesAt(roundIndex);
      assert.ok(await categories.filter({hasText: round.category}).getByText(`${10 - expected.length}/10`, {exact: true}).isVisible());
      const review = dialog.getByRole("region", {name: `${round.category} missed answers`});
      assert.equal(await review.getByRole("listitem").count(), expected.length);
      for (const index of expected) {
        const [prompt, correct, wrong] = round.questions[index];
        const entry = review.getByRole("listitem").filter({hasText: prompt});
        assert.equal(await entry.getAttribute("value"), String(index + 1));
        assert.ok(await entry.getByText(`Your answer: ${wrong}`, {exact: true}).isVisible());
        assert.ok(await entry.getByText(`Correct answer: ${correct}`, {exact: true}).isVisible());
      }
    }
    assert.equal(await dialog.getByText(intelligenceRounds[0].questions[1][0], {exact: true}).count(), 0, "correct answers are not listed as mistakes");
    await dialog.getByRole("region", {name: `${intelligenceRounds.at(-1).category} missed answers`}).scrollIntoViewIfNeeded();
    assert.equal(await mockRequests(), 15, "eleven rewards plus the intentional no-fill and early-close attempts");
    assert.equal(await dialog.getByRole("button").count(), 0);
    assert.equal(await dialog.getByText(intelligenceTest.popup.adNote, {exact: true}).count(), 0);
    assert.equal(starts.length, 1, "only the first ad records QuizStart");
    assert.equal(page.url(), campaignUrl.href, "the whole test runs on one page");
    await page.goto(new URL(quest + "?fbclid=demo", base).href);
    await page.locator("[data-rewarded-gallery][data-popup-resolved]").waitFor();
    assert.equal(await dialog.count(), 0);
    assert.equal(await page.evaluate(() => scrollY), 0);
    const quiz = page.locator("[data-quick-intelligence]");
    for (const [index, item] of reasoningQuestions.entries()) {
      await quiz.getByRole("heading", {name: item.prompt}).waitFor();
      assert.equal(await quiz.locator("progress").getAttribute("value"), String(index + 1));
      assert.equal(await quiz.getByRole("button").count(), 4);
      const answer = index < 6 ? item.correctId : item.choices.find(choice => choice.id !== item.correctId).id;
      const choice = quiz.locator('[data-quick-answer="' + answer + '"]');
      await choice.click();
      await page.clock.fastForward(500);
    }
    await quiz.getByRole("heading", {name: "You scored 6 out of 8"}).waitFor();
    assert.ok(await quiz.getByText("You passed the challenge!").isVisible());
    await quiz.getByText("Review Answers").click();
    assert.equal(await quiz.locator("details li").count(), 8);
    assert.ok(await quiz.getByText(reasoningQuestions.at(-1).explanation).isVisible());
    await quiz.getByRole("button", {name: "Try Again"}).click();
    await quiz.getByText("Question 1 of 8").waitFor();
    assert.equal(starts.length, 1, "answering, results and retry never request another ad");
    assert.equal(await mockRequests(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(quest + " " + width + "px: landing reward, 100 questions, ten checkpoints, no-fill/early close, final score and quick test passed.");
  }

  const firstPaint = await browser.newPage({ viewport: {width: 390, height: 800} });
  await firstPaint.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin !== base.origin || route.request().resourceType() === "script" ? route.abort() : route.continue();
  });
  await firstPaint.goto(new URL(quest + "?fbclid&utm", base).href);
  assert.ok(await firstPaint.getByRole("dialog", {name: intelligenceTest.title}).isVisible());
  assert.equal(await firstPaint.locator("[data-rewarded-gallery]").getAttribute("data-popup-resolved"), null);
  assert.equal(await firstPaint.locator("[data-gallery-body]").isVisible(), false);
  await firstPaint.goto(new URL(quest + "?fbclid", base).href);
  assert.equal(await firstPaint.getByRole("dialog").count(), 0, "fbclid alone does not open the popup on first paint");
  await firstPaint.close();
  console.log(quest + ": popup appears before hydration.");
} finally {
  await browser.close();
}
