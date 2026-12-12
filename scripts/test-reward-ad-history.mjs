import assert from "node:assert/strict";
import { chromium, webkit } from "playwright-core";

const base = new URL(process.env.REWARD_TEST_URL ?? "http://127.0.0.1:3220");
const browser = process.argv.includes("--webkit")
  ? await webkit.launch()
  : await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });

async function withPage(path, check) {
  const page = await browser.newPage({ viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true });
  let documents = 0;
  const errors = [];
  try {
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    });
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.addInitScript(() => {
      const listeners = new Map();
      let slot;
      const emit = (name, data) => listeners.get(name)?.({slot, ...data});
      const ready = () => queueMicrotask(() => emit("rewardedSlotReady", {
        makeRewardedVisible() {
          history.pushState(history.state, "", "#goog_rewarded");
          return true;
        },
      }));
      window.adTest = {
        grant: () => emit("rewardedSlotGranted"),
        close: () => emit("rewardedSlotClosed"),
        removeFragment: () => new Promise(resolve => {
          window.addEventListener("popstate", resolve, {once: true});
          history.back();
        }),
        requested: 0,
      };
      const service = {
        addEventListener: (name, listener) => listeners.set(name, listener),
        refresh: ready,
      };
      window.googletag = {
        cmd: {push: callback => callback()},
        enums: {OutOfPageFormat: {REWARDED: "REWARDED"}},
        pubads: () => service,
        getConfig: () => ({disableInitialLoad: true}),
        display: () => { window.adTest.requested++; },
        defineOutOfPageSlot: () => (slot = {addService() {return this;}}),
        destroySlots: () => true,
      };
    });
    await page.goto(new URL(path, base).href);
    await check(page, () => documents);
    assert.deepEqual(errors, [], path);
    console.log(`PASS ${path}`);
  } finally {
    await page.close();
  }
}

async function showAd(page, label) {
  await page.getByRole("button", {name: label, exact: true}).tap();
  await page.waitForURL(url => url.hash === "#goog_rewarded");
}

async function completeAd(page, {granted = true, closeFirst = false} = {}) {
  await page.evaluate(async ({granted, closeFirst}) => {
    if (granted) window.adTest.grant();
    if (closeFirst) window.adTest.close();
    await window.adTest.removeFragment();
    if (!closeFirst) window.adTest.close();
  }, {granted, closeFirst});
}

async function checkArticle(path, startingCta, isNurse = false) {
  await withPage(path, async (page, documents) => {
    const article = page.locator("[data-rewarded-gallery][data-popup-resolved]");
    const body = article.locator("[data-gallery-body]");
    await article.locator("[data-rewarded-article-landing][data-popup-resolved]").waitFor();
    assert.equal(await body.isVisible(), false);
    assert.equal(await page.evaluate(() => window.adTest.requested), 0);

    await showAd(page, startingCta);
    await completeAd(page, {granted: false});
    await page.getByRole("button", {name: startingCta, exact: true}).waitFor();
    assert.equal(await page.locator("[data-article-entry-progress]").count(), 0);
    for (const [index, label] of [startingCta, "Watch Ad", "Watch Final Ad"].entries()) {
      await showAd(page, label);
      await completeAd(page, {closeFirst: index === 1});
      if (index < 2) {
        await page.locator(`[data-article-entry-progress="${index + 1}"]`).waitFor();
        assert.equal(await body.isVisible(), false);
      }
    }
    await body.waitFor();
    assert.equal(documents(), 1);
    assert.equal(await page.evaluate(() => window.adTest.requested), 4);
    if (isNurse) {
      assert.equal(await body.locator(":scope > section").count(), 70);
      await body.getByRole("heading", {name: "Connection Without a Conversation"}).scrollIntoViewIfNeeded();
      assert.equal(await page.getByText("Next Page", {exact: true}).count(), 0);
      assert.equal(await page.getByRole("heading", {level: 1, name: "Things That Hospice Nurses Notice Before Death"}).count(), 1);
      assert.equal(await page.evaluate(() => window.adTest.requested), 4, "no ads between article sections");
    }
  });
}

async function checkIntelligence(query, extra) {
  await withPage("/intelligence?" + query, async (page, documents) => {
    await page.locator("[data-intelligence-experience][data-popup-resolved]").waitFor();
    await showAd(page, "Start Test");
    if (extra) {
      await completeAd(page);
      await page.locator('[data-intelligence-entry="2"]').waitFor();
      await showAd(page, "Watch Ad");
      await completeAd(page);
      await page.locator('[data-intelligence-entry="1"]').waitFor();
      await showAd(page, "Watch Final Ad");
    }
    // The final grant advances the quiz while the ad is still open.
    await page.evaluate(() => window.adTest.grant());
    await page.locator("[data-intelligence-question]").waitFor();
    assert.equal(new URL(page.url()).hash, "#goog_rewarded");
    await completeAd(page, {granted: false, closeFirst: extra});
    await page.waitForURL(url => url.hash === "" && url.searchParams.get("iqStep") === "questions");
    assert.equal(documents(), 1);
    for (const [name, value] of new URLSearchParams(query)) assert.equal(new URL(page.url()).searchParams.get(name), value);
    await page.reload();
    await page.locator("[data-intelligence-question]").waitFor();
    assert.equal(await page.evaluate(() => window.adTest.requested), 0);
  });
}

async function checkMobilityGuide() {
  await withPage("/mobility?utm_source=test", async (page, documents) => {
    await showAd(page, "Claim Now");
    await completeAd(page);
    await showAd(page, "See more");
    await completeAd(page, {closeFirst: true});
    await page.getByRole("region", {name: "Full guide", exact: true}).waitFor();
    assert.equal(documents(), 1);
    assert.equal(await page.evaluate(() => window.adTest.requested), 2);
  });
}

try {
  await checkArticle("/nurse", "See the Signs", true);
  await checkArticle("/nurse?utm_source=test&fbclid=test", "See the Signs", true);
  await checkArticle("/photo?utm_source=test&fbclid=test", "See Now");
  await checkArticle("/cat?utm_source=test&fbclid=test", "See Why");
  await checkArticle("/mobilityscooter?utm_source=test&fbclid=test", "Claim Now");
  await checkMobilityGuide();
  await checkArticle("/beaches?utm_source=test", "See Now");
  await checkIntelligence("utm_source=test&fbclid=test", true);
  await checkIntelligence("utm_source=test", false);
  const legacy = await fetch(new URL("/nurse/slide/17?utm_source=test", base), {redirect: "manual"});
  assert.equal(legacy.status, 301);
  assert.equal(legacy.headers.get("location"), "/nurse?utm_source=test");
} finally {
  await browser.close();
}
