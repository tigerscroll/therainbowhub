import assert from "node:assert/strict";
import { chromium, devices, webkit } from "playwright-core";
import { intelligenceTest } from "../lib/intelligenceTest.ts";
import { iqSummary } from "../lib/iqScore.ts";
import { iqStages, quickIntelligenceCopy as enCopy, quickIntelligenceQuestions as questions } from "../lib/quickIntelligence.ts";

// Use the local preview with --intelligence-demo. No live ad traffic.
const base = new URL(process.env.INTELLIGENCE_TEST_URL ?? "http://127.0.0.1:3207");
const iphone = process.argv.includes("--iphone");
const browser = iphone ? await webkit.launch() : await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const quest = intelligenceTest.path;
const missed = new Set([1, 2, 3, 5, 6, 7, 23, 37]);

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
  for (const [width, height] of iphone ? [[390, 664]] : [[390, 664], [1280, 800]]) {
    const touch = width < 400;
    const page = await browser.newPage({ ...(iphone ? devices["iPhone 13"] : {}), viewport: { width, height }, hasTouch: touch, isMobile: touch });
    page.setDefaultTimeout(6000);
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
      const service = {
        addEventListener: (name, fn) => listeners.set(name, [...(listeners.get(name) ?? []), fn]),
        removeEventListener: (name, fn) => listeners.set(name, (listeners.get(name) ?? []).filter(listener => listener !== fn)),
        refresh(slots) { window.intelligenceAdTest.initialInterstitialLoads.push(...slots.map(slot => slot.id)); },
      };
      let slot;
      const emit = (name, detail) => (listeners.get(name) ?? []).forEach(fn => fn({slot, ...detail}));
      const adTest = window.intelligenceAdTest = {
        requests: 0, shows: 0, destroyed: 0, noFill: false, slots: [], inline: 0,
        interstitials: [], retiredInterstitials: [], initialInterstitialLoads: [], navigationLinks: [], emit,
      };
      window.addEventListener("click", event => {
        const link = event.target instanceof Element && event.target.closest('a[data-google-interstitial="true"]');
        if (link && event.isTrusted) adTest.navigationLinks.push([link.href, adTest.interstitials.at(-1)?.id]);
      }, true);
      window.googletag = {
        cmd: { push: fn => fn() },
        enums: { OutOfPageFormat: { REWARDED: "rewarded", INTERSTITIAL: "interstitial" } },
        getConfig: () => ({disableInitialLoad: false}),
        pubads: () => service,
        defineOutOfPageSlot: (path, format) => {
          if (format === "interstitial") {
            const created = {id: `interstitial-${adTest.interstitials.length + 1}`, path, format, addService() {}};
            adTest.interstitials.push(created);
            return created;
          }
          adTest.slots.push([path, format]);
          return { addService() {} };
        },
        defineSlot() { adTest.inline++; return null; },
        destroySlots: slots => {
          slots.forEach(slot => {
            if (slot.format === "interstitial") adTest.retiredInterstitials.push(slot.id);
            else adTest.destroyed++;
          });
          return true;
        },
        display: requested => {
          if (requested?.format === "interstitial") return;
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
    assert.equal(await page.locator("[data-intelligence-guide] h2").textContent(), "About the Quick Intelligence Test");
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
    const start = experience.getByRole("link", {name: intelligenceTest.popup.cta});
    assert.equal(await start.evaluate(el => getComputedStyle(el).minBlockSize), "86px");
    assert.equal(await experience.locator("[data-ad-disclosure]").count(), 0);
    const slots = () => page.evaluate(() => window.intelligenceAdTest.slots.length);
    const signal = name => page.evaluate(event => window.intelligenceAdTest.emit(event), name);
    const questionScreen = experience.locator("[data-intelligence-question]");
    const checkpoint = experience.locator("[data-intelligence-checkpoint]");
    const go = async link => {
      await page.waitForFunction(() => window.intelligenceAdTest.interstitials.length === 1);
      assert.equal(await slots(), 0);
      assert.equal(await link.getAttribute("data-google-interstitial"), "true");
      assert.equal(await page.evaluate(() => window.intelligenceAdTest.interstitials[0].path), "/22677279144/display");
      const before = documentRequests;
      if (touch) await link.tap(); else await link.click();
      await questionScreen.waitFor();
      assert.equal(documentRequests, before + 1);
      assert.equal(await page.evaluate(() => window.intelligenceAdTest.interstitials.length), 0);
      assert.equal(await slots(), 0);
    };
    await go(start);
    const answers = [];
    for (const [index, item] of questions.entries()) {
      const stage = Math.floor(index / 5);
      const number = index % 5 + 1;
      await questionScreen.getByText("Question " + number + " of 5", {exact:true}).waitFor();
      assert.ok((await questionScreen.locator("[data-stage-title]").textContent()).includes(iqStages[stage][1]));
      if (stage === 3 || stage === 17) {
        assert.equal(await questionScreen.getByRole("button").count(), 1);
        await questionScreen.getByRole("button", {name:"Reveal Question"}).evaluate(button => button.click());
        await questionScreen.getByRole("heading", {name:item.presentation.question, exact:true}).waitFor();
        assert.ok(!(await questionScreen.innerText()).includes(item.presentation.display));
      }
      assert.equal(await questionScreen.getByRole("heading").textContent(), item.presentation.question);
      const choices = questionScreen.getByRole("button");
      assert.deepEqual(await choices.allTextContents(), item.choices.map(choice => choice.label));
      assert.equal(await questionScreen.locator("progress").getAttribute("value"), String(number));
      assert.equal(await questionScreen.locator("progress").getAttribute("max"), "5");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      if (!index) await assertTopAligned(questionScreen, "questions remain top-aligned");
      const answer = missed.has(index) ? "a3" : "a1";
      answers.push(answer);
      const button = choices.nth(item.choices.findIndex(c => c.id === answer));
      if (!index && touch) await button.tap(); else await button.evaluate(el => el.click());
      await page.clock.fastForward(550);
      if (number !== 5 || index === 99) continue;
      await checkpoint.waitFor();
      assert.equal(await checkpoint.getAttribute("data-intelligence-checkpoint"), String(stage + 1));
      assert.equal(await checkpoint.locator("[data-iq-score]").getAttribute("data-iq-score"), String(iqSummary(answers).value));
      assert.ok((await checkpoint.innerText()).includes(iqStages[stage + 1][1]));
      assert.doesNotMatch(await checkpoint.innerText(), /clinical|entertainment/i);
      if (stage === 1) {
        await page.reload();
        await checkpoint.waitFor();
        assert.equal(await checkpoint.getAttribute("data-intelligence-checkpoint"), "2");
      }
      await go(checkpoint.getByRole("link", {name:"Continue"}));
    }
    const prep = experience.locator("[data-intelligence-prepare]");
    await prep.waitFor();
    await page.clock.fastForward(4500);
    const unlock = prep.getByRole("button", {name:"See My IQ"});
    await unlock.waitFor();
    assert.equal(await slots(), 0);
    await assertAdNoteAtBottom(unlock, experience.getByText(enCopy.adNote,{exact:true}));
    const result = experience.locator("[data-intelligence-results]");
    await unlock.click();
    await page.waitForFunction(() => window.intelligenceAdTest.shows === 1);
    await signal("rewardedSlotClosed");
    await experience.getByText(enCopy.adClosed).waitFor();
    assert.equal(await result.count(),0);
    await unlock.click();
    await page.waitForFunction(() => window.intelligenceAdTest.shows === 2);
    await signal("rewardedSlotGranted");
    assert.equal(await result.count(),0);
    await signal("rewardedSlotClosed");
    await result.waitFor();
    assert.equal(await result.locator("[data-iq-score]").getAttribute("data-iq-score"),String(iqSummary(answers).value));
    assert.match(await result.innerText(), /For entertainment only/);
    assert.equal(await result.locator("ol[aria-labelledby] li").count(),100);
    assert.equal(starts.length, 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(quest + " " + width + "px: 20 stages, 100 answers, interstitial links, final reward and review passed.");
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
