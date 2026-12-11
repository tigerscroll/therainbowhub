import assert from "node:assert/strict";
import { chromium, devices, webkit } from "playwright-core";
import { intelligenceTest } from "../lib/intelligenceTest.ts";
import { intelligenceText } from "../lib/intelligenceCopy.ts";
import { careerIntelligenceCopy as enCopy, careerIntelligenceQuestions as questions } from "../lib/intelligenceCareer.ts";
import { intelligenceEntryCopy, intelligenceGameCopy } from "../lib/intelligenceGameCopy.ts";
import { intelligenceSessionKey } from "../lib/intelligenceSession.ts";

// Use the local preview with --intelligence-demo. No live ad traffic.
const base = new URL(process.env.INTELLIGENCE_TEST_URL ?? "http://127.0.0.1:3207");
const iphone = process.argv.includes("--iphone");
const browser = iphone ? await webkit.launch() : await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const quest = intelligenceTest.path;
const missed = new Set([1, 2, 3, 5, 6, 7]);
const total = questions.length;
const questionText = number => intelligenceText(enCopy.question, {number, total});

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
      window.intelligenceAdTest = { requests: 0, shows: 0, destroyed: 0, noFill: false, slots: [], emit };
      window.googletag = {
        cmd: { push: fn => fn() },
        enums: { OutOfPageFormat: { REWARDED: "rewarded" } },
        pubads: () => service,
        defineOutOfPageSlot: (path, format) => {
          window.intelligenceAdTest.slots.push([path, format]);
          return { addService() {} };
        },
        destroySlots: () => {
          window.intelligenceAdTest.destroyed++;
          return true;
        },
        display: requested => {
          slot = requested;
          window.intelligenceAdTest.requests++;
          if (window.intelligenceAdTest.noFill) emit("slotRenderEnded", {isEmpty: true});
          else emit("rewardedSlotReady", {makeRewardedVisible() { window.intelligenceAdTest.shows++; return true; }});
        },
      };
    });
    const campaignUrl = new URL(quest + "?utm_source=demo&fbclid=demo", base);
    await page.goto(campaignUrl.href);
    const experience = page.locator("[data-intelligence-experience][data-campaign]");
    await experience.waitFor();
    assert.equal(await experience.getByRole("heading").innerText(), enCopy.popupTitle);
    assert.ok((await page.title()).includes(enCopy.title));
    assert.equal(await page.locator('meta[name="description"]').getAttribute("content"), enCopy.description);
    await assertPageScrollUnlocked(experience);
    assert.equal(await experience.evaluate(node => getComputedStyle(node).alignItems), "center");
    await assertFooterBelowFold(page);
    await assertGuideBelowFold(page);
    assert.equal(await page.locator("[data-intelligence-guide] h2").textContent(), "About the Intelligence and Job Fit Quiz");
    const guideHeading = page.getByRole("heading", {name: "How to play", exact: true});
    await guideHeading.scrollIntoViewIfNeeded();
    assert.ok(await guideHeading.evaluate(node => window.scrollY > 0 && node.getBoundingClientRect().top < window.innerHeight));
    await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
    await assertGuideBelowFold(page);
    assert.deepEqual(await experience.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.backgroundColor, css.backdropFilter];
    }), ["rgb(255, 255, 255)", "none"]);
    assert.equal(await experience.getByText(enCopy.intro, { exact: true }).count(), 1);
    if (!touch) await page.mouse.click(2, 2);
    const mockRequests = () => page.evaluate(() => window.intelligenceAdTest.requests);
    const signal = name => page.evaluate(event => window.intelligenceAdTest.emit(event), name);
    const landingHeading = experience.getByRole("heading", {name: enCopy.popupTitle, exact: true});
    const titleFits = await landingHeading.evaluate(heading => {
      const range = document.createRange();
      range.selectNodeContents(heading.lastElementChild);
      return range.getClientRects().length === 1 && range.getBoundingClientRect().width <= heading.clientWidth + 1;
    });
    assert.ok(titleFits, "the original popup title fits on one line without overflowing");
    const start = experience.getByRole("button", {name: intelligenceTest.popup.cta});
    assert.equal(await start.evaluate(el => getComputedStyle(el).minBlockSize), "86px");
    const loading = experience.getByRole("button", {name: /^loading/i});
    const adNote = experience.getByText(intelligenceTest.popup.adNote, {exact: true});
    await assertAdNoteAtBottom(start, adNote);
    assert.equal(await experience.getByText(/tap anywhere/i).count(), 0, "the tap hint is not displayed");
    if (touch) await adNote.tap();
    assert.equal(await mockRequests(), 0, "desktop clicks outside the card and mobile disclosure taps do not request an ad");
    if (touch && !iphone) {
      const input = await page.context().newCDPSession(page);
      await input.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: [{x: 8, y: height - 85}]});
      await input.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: [{x: 8, y: height - 155}]});
      await input.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: [{x: 8, y: height - 260}]});
      await input.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});
      await page.waitForFunction(() => window.scrollY > 0);
      // Let native momentum finish before resetting and testing the next screen's position.
      await page.evaluate(() => new Promise(resolve => {
        let lastY = window.scrollY;
        let steadyFrames = 0;
        function tick() {
          steadyFrames = lastY === window.scrollY ? steadyFrames + 1 : 0;
          lastY = window.scrollY;
          if (steadyFrames >= 5) resolve();
          else window.requestAnimationFrame(tick);
        }
        window.requestAnimationFrame(tick);
      }));
      await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
      assert.equal(await mockRequests(), 0, "swiping the landing scrolls without starting an ad");
      await input.detach();
    }
    assert.equal(starts.length, 0);

    await page.evaluate(() => { window.intelligenceAdTest.noFill = true; });
    if (touch) await page.touchscreen.tap(2, 2);
    else await landingHeading.click();
    await experience.getByRole("status").filter({hasText: "No ad is available"}).waitFor();
    assert.equal(await mockRequests(), 1, "a touch tap outside the card or a desktop title click requests one ad");
    assert.ok(await landingHeading.isVisible());
    await page.evaluate(() => { window.intelligenceAdTest.noFill = false; });
    const card = experience.locator("[data-intelligence-landing]");
    assert.deepEqual(await card.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.getPropertyValue("user-select") || css.getPropertyValue("-webkit-user-select"), css.getPropertyValue("-webkit-tap-highlight-color")];
    }), ["none", "rgba(0, 0, 0, 0)"]);
    const position = { x: 24, y: 18 };
    const ctaStyle = el => {
      const css = getComputedStyle(el);
      return [el.offsetWidth, css.minBlockSize, css.fontSize, css.borderRadius, css.animationName];
    };
    const landingCtaStyle = (await start.evaluate(ctaStyle)).slice(0, 4);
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
    const entryCopy = intelligenceEntryCopy.en;
    const entryDialog = experience.locator("[data-intelligence-entry]");
    const nextAd = entryDialog.getByRole("button", {name: entryCopy.watch, exact: true});
    await page.waitForURL(routeAt("entry-two"));
    await entryDialog.getByRole("heading", {name: entryCopy.two, exact: true}).waitFor();
    const entryCtaStyle = await nextAd.evaluate(ctaStyle);
    assert.deepEqual(entryCtaStyle.slice(0, 4), landingCtaStyle, "entry keeps the landing button geometry");
    assert.match(entryCtaStyle[4], /startTestPulse/);
    assert.ok(await entryDialog.getByText("🧠", {exact: true}).isVisible());
    const adProgress = entryDialog.getByRole("progressbar");
    assert.equal(await adProgress.getAttribute("value"), "1");
    assert.equal(await adProgress.getAttribute("max"), "3");
    assert.match(await entryDialog.locator("[data-progress-fill]").evaluate(el => getComputedStyle(el).animationName), /entryProgressReveal/);
    assert.equal(await questionScreen.count(), 0, "the first ad is not enough to start");
    assert.equal(await mockRequests(), 3, "no additional ad is requested until the next button is chosen");
    await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
    await assertAdNoteAtBottom(nextAd, experience.getByText(enCopy.adNote, {exact: true}));
    if (touch) await page.touchscreen.tap(2, 2);
    else await page.mouse.click(2, 2);
    assert.equal(await mockRequests(), 3, "the additional ads have their own opt-in buttons");
    await nextAd.click();
    await loading.waitFor();
    await signal("rewardedSlotClosed");
    await experience.getByText(enCopy.adClosed, {exact: true}).waitFor();
    assert.ok(await entryDialog.getByRole("heading", {name: entryCopy.two, exact: true}).isVisible());
    await nextAd.click();
    await loading.waitFor();
    await signal("rewardedSlotGranted");
    assert.ok(await entryDialog.getByRole("heading", {name: entryCopy.two, exact: true}).isVisible());
    await signal("rewardedSlotClosed");
    await page.waitForURL(routeAt("entry-one"));
    await entryDialog.getByRole("heading", {name: entryCopy.one, exact: true}).waitFor();
    assert.equal(await adProgress.getAttribute("value"), "2");
    assert.equal(await questionScreen.count(), 0, "the second completed ad is not enough to start");
    await entryDialog.getByRole("button", {name: entryCopy.final, exact: true}).click();
    await loading.waitFor();
    const destroyedBeforeGrant = await page.evaluate(() => window.intelligenceAdTest.destroyed);
    await signal("rewardedSlotGranted");
    await entryDialog.getByText("Ads completed: 3 of 3", {exact: true}).waitFor();
    assert.equal(await adProgress.getAttribute("value"), "3");
    await page.clock.fastForward(400);
    await page.waitForURL(routeAt("questions"));
    await questionScreen.getByText(questionText(1), {exact:true}).waitFor();
    assert.equal(await page.evaluate(() => window.intelligenceAdTest.destroyed), destroyedBeforeGrant, "the final ad overlay stays active on grant");
    assert.equal(await questionScreen.getByRole("button", {disabled:true}).count(), 3, "the prepared question does not take input while the ad is active");
    await signal("rewardedSlotGranted");
    await signal("rewardedSlotClosed");
    await questionScreen.getByRole("button", {disabled:false}).first().waitFor();
    assert.equal(await page.evaluate(() => window.intelligenceAdTest.destroyed), destroyedBeforeGrant + 1, "only close cleans up the ad slot");
    const requestsBeforeQuestions = await mockRequests();
    assert.equal(requestsBeforeQuestions, 6, "there are three successful ad gates plus the scripted retry attempts");
    for (const [index, item] of questions.entries()) {
      await questionScreen.getByText(questionText(index + 1), {exact:true}).waitFor();
      const questionHeading = questionScreen.getByRole("heading", {name:item.presentation.question, exact:true});
      await questionHeading.waitFor();
      if (index === 0) {
        await assertPageScrollUnlocked(experience);
        await assertTopAligned(questionScreen, "questions remain top-aligned after Start");
        assert.equal(await questionHeading.evaluate(node => node === document.activeElement), true);
      }
      assert.equal(await experience.locator("progress").getAttribute("value"), String(index + 1));
      assert.equal(await experience.locator("[data-progress-fill]").evaluate(fill => fill.style.inlineSize), `${((index + 1) / total) * 100}%`);
      assert.deepEqual(await questionScreen.getByRole("button").allTextContents(), item.choices.map(choice => choice.label));
      assert.equal(await experience.getByText(enCopy.adNote, {exact:true}).count(), 0);
      assert.equal(await experience.locator("[data-intelligence-prepare], [data-intelligence-results]").count(), 0);
      const picked = item.choices.find(choice => choice.id === (missed.has(index) ? "a3" : "a1"));
      const choose = questionScreen.getByRole("button", {name:picked.label, exact:true});
      if (index === 0 && touch) await choose.tap();
      else if (index === 1 && !touch) await choose.press("Space");
      else await choose.evaluate(button => button.click());
      if (index <= 1) {
        const selected = questionScreen.locator("button[data-answer-selected]");
        assert.equal(await selected.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(225, 234, 247)", "right and wrong choices have the same highlight");
        assert.equal(await selected.getAttribute("aria-pressed"), "true");
      }
      await page.clock.fastForward(520);
    }
    await page.waitForURL(routeAt("prepare"));
    assert.equal(await mockRequests(), requestsBeforeQuestions, "no ads are requested between questions");
    const prepare = experience.locator("[data-intelligence-prepare]");
    await prepare.getByRole("heading", {name:intelligenceGameCopy.en.calculating, exact:true}).waitFor();
    const watch = prepare.getByRole("button", {name:enCopy.finalResults, exact:true});
    assert.equal(await watch.count(), 0);
    await page.clock.fastForward(4250);
    await watch.waitFor();
    await assertTopAligned(prepare, "the result reveal opens at the top");
    await assertGuideBelowFold(page);
    await assertAdNoteAtBottom(watch, experience.getByText(enCopy.adNote, {exact:true}));
    await page.evaluate(() => { window.intelligenceAdTest.noFill = true; });
    await watch.click();
    await experience.getByRole("status").filter({hasText:"No ad is available"}).waitFor();
    assert.equal(page.url(), routeAt("prepare"));
    await page.evaluate(() => { window.intelligenceAdTest.noFill = false; });
    await watch.evaluate(button => button.click());
    await loading.waitFor();
    await signal("rewardedSlotGranted");
    assert.equal(await experience.locator("[data-intelligence-results]").count(), 0, "a grant alone does not reveal the answers");
    await signal("rewardedSlotClosed");
    await page.waitForURL(routeAt("results"));
    await experience.getByRole("heading", {name:intelligenceText(enCopy.score, {score: total - missed.size, total}), exact:true}).waitFor();
    assert.equal(await experience.locator("[data-intelligence-job-match]").innerText(), "Job to explore: Data analyst");
    assert.match(await experience.locator("[data-intelligence-skill-breakdown]").innerText(), /Number & pattern reasoning: 4\/4/);
    assert.equal(documentRequests, 1, "Start, the questions and the review keep the same document");
    const review = experience.getByRole("list", {name:enCopy.quickReview, exact:true}).getByRole("listitem");
    assert.equal(await review.count(), total, "every question appears in the answer review");
    for (const [index, item] of questions.entries()) {
      const isMissed = missed.has(index);
      const chosen = item.choices.find(choice => choice.id === (isMissed ? "a3" : "a1")).label;
      const correct = item.choices.find(choice => choice.id === "a1").label;
      const row = review.nth(index);
      assert.equal(await row.getAttribute("data-correct"), String(!isMissed));
      assert.ok(await row.getByText(item.prompt, {exact:true}).isVisible());
      assert.ok(await row.getByText(`Your answer: ${chosen}`, {exact:true}).isVisible());
      assert.ok(await row.getByText(`Correct answer: ${correct}`, {exact:true}).isVisible());
      assert.ok(await row.getByText(`Why: ${item.explanation}`, {exact:true}).isVisible());
    }
    assert.equal(starts.length, 1, "only the Start ad records QuizStart");
    await Promise.all([page.waitForURL(routeAt(null)), experience.getByRole("button", {name: intelligenceGameCopy.en.replay, exact: true}).click()]);
    await start.waitFor();
    assert.equal(documentRequests, 1, "replay keeps the original document");
    await page.goto(new URL(quest + "?fbclid=demo", base).href);
    const quiz = page.locator("[data-intelligence-experience][data-popup-resolved]");
    await quiz.waitFor();
    assert.equal(await experience.count(), 0);
    const publicTitle = quiz.getByRole("heading", {name: "What Job Suits Your Intelligence", exact: true});
    assert.ok(await publicTitle.isVisible());
    assert.ok(await publicTitle.evaluate(heading => {
      const text = document.createRange();
      text.selectNodeContents(heading.firstElementChild);
      return Array.from(text.getClientRects()).every(rect => rect.width <= heading.clientWidth + 1);
    }), "the longer public title fits the landing card");
    assert.equal(await quiz.getByText(intelligenceTest.popup.adNote, {exact: true}).count(), 0);
    if (touch) {
      assert.equal(await quiz.getByText(/tap anywhere/i).count(), 0);
      const {y} = await quiz.boundingBox();
      await page.touchscreen.tap(2, Math.max(2, y + 2));
    } else await quiz.getByRole("button", {name: intelligenceTest.popup.cta}).click();
    await quiz.getByText(questionText(1), {exact: true}).waitFor();
    assert.equal(await quiz.getByRole("button").count(), 3);
    assert.equal(await mockRequests(), 0);
    assert.equal(documentRequests, 2, "organic Start also keeps the original document");
    await quiz.locator("[data-intelligence-question]").getByRole("button").first().evaluate(button => button.click());
    await page.clock.fastForward(520);
    await quiz.getByText(questionText(2), {exact: true}).waitFor();
    await page.reload();
    await quiz.getByText(questionText(2), {exact: true}).waitFor();
    assert.equal(documentRequests, 3, "a manual reload restores the exact question");

    await page.evaluate(key => sessionStorage.setItem(key, JSON.stringify({step: "entry-two", answers: []})), intelligenceSessionKey("en"));
    await page.goto(new URL(quest + "?utm_source=demo&iqStep=entry-two", base).href);
    await start.waitFor();
    assert.equal(await entryDialog.count(), 0, "an old entry marker doesn't show extra ads without fbclid");
    await start.click();
    await loading.waitFor();
    await signal("rewardedSlotGranted");
    await questionScreen.getByText(questionText(1), {exact: true}).waitFor();
    await signal("rewardedSlotClosed");
    await questionScreen.getByRole("button", {disabled:false}).first().waitFor();
    assert.equal(await mockRequests(), 1, "UTM alone starts after one ad");
    for (const [index, item] of questions.entries()) {
      await questionScreen.getByRole("heading", {name: item.presentation.question, exact: true}).waitFor();
      await questionScreen.getByRole("button").first().evaluate(button => button.click());
      await page.clock.fastForward(520);
      assert.equal(await entryDialog.count(), 0, `no extra entry after question ${index + 1}`);
    }
    await prepare.getByRole("heading", {name: intelligenceGameCopy.en.calculating, exact: true}).waitFor();
    await page.clock.fastForward(4250);
    await watch.click();
    await loading.waitFor();
    await signal("rewardedSlotGranted");
    await signal("rewardedSlotClosed");
    await experience.locator("[data-intelligence-results]").waitFor();
    assert.equal(await mockRequests(), 2, "UTM alone requests exactly one start ad and one results ad");
    assert.deepEqual(errors, []);
    await page.close();
    console.log(quest + " " + width + "px: 16 puzzles, job match, answer explanations, entry progress, and ad gates passed.");
  }

  const firstPaint = await browser.newPage({ viewport: {width: 390, height: 200} });
  await firstPaint.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin !== base.origin || route.request().resourceType() === "script" ? route.abort() : route.continue();
  });
  await firstPaint.goto(new URL(quest + "?utm", base).href);
  const frame = firstPaint.locator("[data-intelligence-experience]");
  assert.ok(await frame.getByRole("heading", {name: enCopy.popupTitle, exact: true}).isVisible());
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
  assert.ok(await frame.getByRole("heading", {name: enCopy.title, exact: true}).isVisible());
  await assertPageScrollUnlocked(frame);
  await firstPaint.close();
  console.log(quest + ": campaign landing appears before hydration and can scroll on a short screen.");
} finally {
  await browser.close();
}
