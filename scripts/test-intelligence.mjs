import assert from "node:assert/strict";
import { chromium, devices, webkit } from "playwright-core";
import { intelligenceTest } from "../lib/intelligenceTest.ts";
import { englishIntelligenceEdition, englishIntelligenceCopy as enCopy } from "../lib/intelligenceCopy.ts";
import { intelligenceGameCopy } from "../lib/intelligenceGameCopy.ts";
import { getIntelligenceQuestions } from "../lib/intelligenceShortQuiz.ts";

// Use the local preview with --intelligence-demo. No live ad traffic.
const base = new URL(process.env.INTELLIGENCE_TEST_URL ?? "http://127.0.0.1:3207");
const iphone = process.argv.includes("--iphone");
const browser = iphone ? await webkit.launch() : await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const quest = intelligenceTest.path;
const questions = getIntelligenceQuestions(englishIntelligenceEdition, "en");
const missed = new Set([0, 6]);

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
    const routeAt = marker => {
      const url = new URL(campaignUrl);
      if (marker) url.searchParams.set("iqStep", marker);
      return url.href;
    };
    const questionScreen = experience.locator("[data-intelligence-question]");
    const pickedLabels = [];
    for (const [questionIndex, item] of questions.entries()) {
      const {presentation} = item;
      await page.waitForURL(routeAt(String(questionIndex + 1)));
      const questionHeading = experience.getByRole("heading", {name: presentation.question, exact: true});
      await questionHeading.waitFor();
      if (questionIndex === 0) {
        await assertPageScrollUnlocked(experience);
        await assertTopAligned(questionScreen, "questions remain top-aligned after a document load");
        await assertFooterBelowFold(page);
        assert.deepEqual(await questionHeading.evaluate(node => [node === document.activeElement, getComputedStyle(node).outlineStyle]), [true, "none"]);
        if (!touch) {
          await page.keyboard.press("Tab");
          assert.equal(await experience.getByRole("button").first().evaluate(node => node === document.activeElement && getComputedStyle(node).outlineStyle), "solid");
        }
      }
      assert.equal(await experience.locator("progress").getAttribute("value"), String(questionIndex + 1));
      assert.equal(await experience.locator("[data-progress-fill]").evaluate(fill => fill.style.inlineSize), `${(questionIndex + 1) * 10}%`);
      assert.deepEqual(await questionScreen.getByRole("button").allTextContents(), item.choices.map(choice => choice.label));
      assert.equal(await experience.getByText(intelligenceTest.popup.adNote, {exact: true}).count(), 0);
      const picked = item.choices.find(choice => choice.id === (missed.has(questionIndex) ? "a3" : "a1"));
      pickedLabels.push(picked.label);
      const choose = questionScreen.getByRole("button", {name: picked.label, exact: true});
      const after = questionIndex === questions.length - 1 ? "prepare" : String(questionIndex + 2);
      // Chromium's Playwright driver may wait for the held navigation before reading the document.
      const holdForSelection = questionIndex === 0 && iphone;
      const release = Promise.withResolvers();
      const requested = Promise.withResolvers();
      if (holdForSelection) {
        await page.route(routeAt(after), async route => {
          requested.resolve();
          await release.promise;
          await route.continue();
        }, {times: 1});
      }
      const loaded = page.waitForURL(routeAt(after), {waitUntil: "domcontentloaded"});
      if (questionIndex === 0 && touch) {
        const pointer = {pointerId: 1, pointerType: "touch", button: 0, isPrimary: true};
        await choose.dispatchEvent("pointerdown", pointer);
        await choose.dispatchEvent("pointerup", pointer);
        await choose.dispatchEvent("lostpointercapture", pointer);
        assert.equal(await choose.evaluate(button => getComputedStyle(button).backgroundColor), "rgb(241, 242, 244)");
        await page.clock.fastForward(150);
        await choose.tap();
      } else if (questionIndex === 1 && !touch) {
        await choose.press("Space");
      } else await choose.click();
      if (questionIndex <= 1) {
        const selected = questionScreen.locator("button[data-answer-selected]");
        assert.equal(await selected.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(225, 234, 247)", "right and wrong choices have the same highlight");
        assert.equal(await selected.getAttribute("aria-pressed"), "true");
        assert.equal(await questionScreen.locator("[data-result], [data-hot], [role=status]").count(), 0, "no outcome is exposed during the quiz");
      }
      await page.clock.fastForward(520);
      if (holdForSelection) {
        try {
          await requested.promise;
          const selection = await page.evaluate(() => {
            const button = document.querySelector("[data-intelligence-question] button[data-answer-selected]");
            return [button?.textContent, button?.getAttribute("aria-pressed")];
          });
          assert.deepEqual(selection, [picked.label, "true"], "the choice remains selected while the next document loads");
        } finally {
          release.resolve();
        }
      }
      await loaded;
    }
    assert.equal(documentRequests, 12, "landing, Start, and every answer load separate documents");
    assert.equal(await mockRequests(), 0, "no ads are requested in the question or calculation documents");
    const calculating = experience.getByRole("heading", {name: intelligenceGameCopy.en.calculating, exact: true});
    await calculating.waitFor();
    assert.equal(await experience.getByRole("button", {name: enCopy.finalResults, exact: true}).count(), 0);
    assert.equal(await experience.locator("[data-intelligence-results]").count(), 0);
    const ui = intelligenceGameCopy.en;
    const nudge = experience.getByRole("button", {name: ui.calculationNudge, exact: true});
    const status = experience.getByRole("status");
    assert.equal(await status.innerText(), ui.calculationGather);
    await nudge.evaluate(button => button.click());
    assert.equal(await nudge.locator('[aria-hidden="true"]').textContent(), "🧠✦");
    await page.clock.runFor(1450);
    assert.equal(await status.innerText(), ui.calculationCheck);
    await page.clock.runFor(1450);
    assert.equal(await status.innerText(), ui.calculationPrepare);
    assert.equal(await experience.getByRole("button", {name: enCopy.finalResults, exact: true}).count(), 0);
    await page.clock.fastForward(1450);
    const watch = experience.getByRole("button", {name: enCopy.finalResults, exact: true});
    await watch.waitFor();
    await assertAdNoteUnderButton(watch, experience.getByText(intelligenceTest.popup.adNote, {exact: true}));
    await page.evaluate(() => { window.intelligenceAdTest.noFill = true; });
    await watch.click();
    await experience.getByRole("status").filter({hasText: "No ad is available"}).waitFor();
    assert.equal(await experience.locator("[data-intelligence-results]").count(), 0);
    await page.evaluate(() => { window.intelligenceAdTest.noFill = false; });
    await watch.click();
    await loading.waitFor();
    await signal("rewardedSlotGranted");
    assert.equal(await experience.locator("[data-intelligence-results]").count(), 0, "results stay hidden until the reward closes");
    await Promise.all([page.waitForURL(routeAt("results")), signal("rewardedSlotClosed")]);
    await experience.getByRole("heading", {name: "You scored 8 out of 10", exact: true}).waitFor();
    assert.equal(documentRequests, 13, "the final result loads a fresh document");
    const categories = experience.getByRole("list", {name: "Scores by category"}).getByRole("listitem");
    assert.equal(await categories.count(), 10);
    assert.ok(await experience.getByRole("heading", {name: "Incorrect answers (2)", exact: true}).isVisible());
    for (const [index, item] of questions.entries()) {
      assert.ok(await categories.filter({hasText: item.category}).getByText(missed.has(index) ? "0/1" : "1/1", {exact: true}).isVisible());
      if (!missed.has(index)) continue;
      const review = experience.getByRole("region", {name: `${item.category} missed answers`});
      assert.ok(await review.getByText(item.prompt, {exact: true}).isVisible());
      assert.ok(await review.getByText(`Your answer: ${pickedLabels[index]}`, {exact: true}).isVisible());
      assert.ok(await review.getByText(`Correct answer: ${item.choices.find(choice => choice.id === "a1").label}`, {exact: true}).isVisible());
    }
    assert.equal(starts.length, 1, "only the Start ad records QuizStart, even across full page loads");
    await Promise.all([page.waitForURL(routeAt(null)), experience.getByRole("button", {name: intelligenceGameCopy.en.replay, exact: true}).click()]);
    await start.waitFor();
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
    console.log(quest + " " + width + "px: ten questions, full-page loads, neutral answers, calculation screen, ad gates and review passed.");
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
