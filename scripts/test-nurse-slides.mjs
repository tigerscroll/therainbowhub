import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const base = new URL(process.env.NURSE_TEST_URL ?? "http://localhost:3198");
const gallery = JSON.parse(readFileSync("data/galleries/hospice-nurses.json", "utf8"));
const target = new URL("/nurse?utm_source=test", base);
const landingTitle = "What Nurses See Before Death";
const landingCta = "See Signs";
const presageUrl = "https://mwtw.presage.io/v1/tag.js";
const gumgumUrl = "https://js.gumgum.com/services.js";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });

function assertVendorTags(html, path) {
  const tags = html.match(/<(?:script|link)\b[^>]*>/g) ?? [];
  assert.ok(tags.every(tag => !tag.includes(presageUrl)), `${path} does not load or preload Ogury`);
  assert.equal(tags.filter(tag => tag.includes(gumgumUrl)).length, 1, `${path} includes GumGum exactly once`);
  const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/)?.[1] ?? "";
  assert.match(body, /<script\b[^>]*>ggv2id='r17tdxya';<\/script>\s*<script\b[^>]*src="https:\/\/js\.gumgum\.com\/services\.js"/,
    `${path} sets the placement ID immediately before the footer tag`);
}

const rootHtml = readFileSync("out/nurse.html", "utf8");
assert.match(rootHtml, /data-slide-gallery="1"/);
assert.match(rootHtml, /data-rewarded-article-landing="true"/);
assert.match(rootHtml, /id="nurse-entry-title"[^>]*>What Nurses See Before Death<\/h1>/);
assert.doesNotMatch(rootHtml, /hospice-landing-icon\.webp/);
assert.doesNotMatch(rootHtml, /data-nurse-entry|data-nurse-popup-dialog/);
assertVendorTags(rootHtml, "/nurse");

for (const item of gallery.items) {
  const path = `out/nurse/slide/${item.number}.html`;
  const html = readFileSync(path, "utf8");
  assert.ok(html.includes(`data-slide-gallery="${item.number}"`), `${path} renders the right slide at first paint`);
  if (item.number > 1) assert.ok(html.includes(item.image.src));
  assertVendorTags(html, path);
  assert.equal(html.includes(`data-nurse-reward="${item.number}"`), item.number === 1 || item.number % 5 === 0);
  const article = html.match(/<article\b[^>]*data-slide-gallery="\d+"[^>]*>(.*?)<\/article>/s)?.[1] ?? "";
  assert.match(article, item.number === 1
    ? /data-rewarded-article-landing="true"/
    : /<div\b[^>]*data-nurse-media[^>]*>\s*<img\b[^>]*><\/div>\s*<p\b/);
}

for (const path of ["index.html", "intelligence.html", "fr/intelligence.html", "fr.html", "404.html"]) {
  assertVendorTags(readFileSync(`out/${path}`, "utf8"), path);
}

async function blockExternalScripts(page) {
  const requests = [];
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (/(?:^|\.)(?:presage\.io|ogury\.com)$/.test(url.hostname)) requests.push(url.href);
    return url.origin === base.origin ? route.continue() : route.abort();
  });
  return requests;
}

async function assertGumGumTag() {
  const page = await browser.newPage();
  try {
    await blockExternalScripts(page);
    await page.route(gumgumUrl, route => route.fulfill({
      contentType: "application/javascript",
      body: "window.gumgumPlacementAtLoad = window.ggv2id; window.gumgumLoads = (window.gumgumLoads || 0) + 1;",
    }));
    await page.addInitScript(() => {
      window.googlefc = { callbackQueue: [] };
      window.__tcfapi = (command, version, listener) => {
        if (command !== "addEventListener" || version !== 2) return;
        listener({cmpStatus: "loaded", eventStatus: "tcloaded", gdprApplies: true, vendor: {consents: {61: false}}}, true);
      };
    });
    for (const [path, ready] of [
      ["/nurse/slide/1", '[data-rewarded-article-landing][data-popup-resolved] button'],
      ["/fr/intelligence", "[data-intelligence-experience][data-popup-resolved]"],
    ]) {
      await page.goto(new URL(path, base).href);
      await page.locator(ready).waitFor();
      assert.deepEqual(await page.evaluate(() => [window.gumgumPlacementAtLoad, window.gumgumLoads]), ["r17tdxya", 1]);
      assert.equal(await page.locator(`script[src="${gumgumUrl}"]`).count(), 1);
      assert.equal(await page.locator('script[src*="presage.io"], script[src*="ogury.com"]').count(), 0);
    }
    console.log("GumGum runs once from the shared footer without a consent callback; Ogury stays off.");
  } finally { await page.close(); }
}

async function run(width, noFill) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
  const errors = [];
  let documents = 0;
  try {
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    });
    const requests = await blockExternalScripts(page);
    await page.addInitScript(noFill => {
      const listeners = new Map();
      const service = {
        addEventListener(name, callback) { listeners.set(name, callback); },
        removeEventListener(name, callback) { if (listeners.get(name) === callback) listeners.delete(name); },
      };
      window.nurseAds = { slots: [], displayed: [], visible: 0, destroyed: 0 };
      window.nurseNoFill = noFill;
      window.closeNurseAd = granted => {
        const slot = window.nurseAds.slots.at(-1);
        if (granted) listeners.get("rewardedSlotGranted")?.({slot});
        listeners.get("rewardedSlotClosed")?.({slot});
      };
      window.googletag = {
        cmd: { push(callback) { callback(); } },
        enums: { OutOfPageFormat: { INTERSTITIAL: "INTERSTITIAL", REWARDED: "REWARDED" } },
        pubads: () => service,
        display(slot) {
          window.nurseAds.displayed.push(slot.path);
          queueMicrotask(() => listeners.get("rewardedSlotReady")?.({
            slot, makeRewardedVisible() { window.nurseAds.visible++; return true; },
          }));
        },
        destroySlots() { window.nurseAds.destroyed++; return true; },
        defineOutOfPageSlot(path, format) {
          const slot = { path, format, addService() { return this; }, setConfig() {} };
          window.nurseAds.slots.push(slot);
          return window.nurseNoFill ? null : slot;
        },
      };
    }, noFill);

    await page.goto(target.href);
    const article = page.locator("[data-slide-gallery]");
    const next = page.getByRole("link", { name: "Next Page", exact: true });
    const intro = page.getByRole("region", {name:landingTitle, exact:true});
    const landing = intro.locator("[data-rewarded-article-landing][data-popup-resolved]");
    await landing.waitFor();
    assert.deepEqual(await landing.evaluate(node => {
      const style = getComputedStyle(node);
      return [style.backgroundColor, style.backdropFilter];
    }), ["rgb(255, 255, 255)", "none"]);
    assert.notEqual(await page.locator("html").evaluate(node => getComputedStyle(node).overflowY), "hidden");
    const guide = page.getByRole("region", {name:"About the Hospice Care Gallery", exact:true});
    assert.ok((await guide.boundingBox()).y >= page.viewportSize().height - 1, "the About section starts below the first screen");
    await guide.getByRole("heading", {name:"How to read it"}).scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(() => scrollY > 0), "the About section can be read by scrolling");
    await page.evaluate(() => scrollTo({top:0, behavior:"instant"}));
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots), [], "nothing is requested before opt-in");

    async function assertSlide(index) {
      await page.locator(`[data-slide-gallery="${index}"]`).waitFor();
      const item = gallery.items[index - 1];
      assert.equal(await article.locator("h1").innerText(), index === 1 ? landingTitle : item.title);
      const copy = article.locator(":scope > p");
      if (index === 1) {
        assert.equal(await intro.locator("img").count(), 0, "the landing has no icon");
        assert.ok(await intro.getByText("Nurses reveal exactly what happens before death.", {exact:true}).isVisible());
      } else {
        assert.equal(await article.locator("img").getAttribute("src"), item.image.src);
        assert.equal(await copy.count(), 1);
        assert.equal(await copy.innerText(), item.paragraphs[0]);
      }
      assert.deepEqual(requests, [], "Ogury is not contacted on the slides");
    }

    async function advance(slide, href, label = slide === 1 ? landingCta : "Next Page") {
      const gate = slide === 1 ? intro : article;
      const offer = gate.getByRole("button", {name: label, exact: true});
      if (slide !== 1 && slide % 5 !== 0) {
        assert.equal(await offer.count(), 0);
        await Promise.all([page.waitForURL(href), next.click()]);
        return;
      }
      await offer.waitFor();
      if (slide === 1) {
        assert.deepEqual(await offer.evaluate(node => {
          const style = getComputedStyle(node);
          return [style.minBlockSize, style.fontSize, node.offsetWidth === node.parentElement.clientWidth];
        }), ["86px", "24.8px", true], "the nurse landing CTA matches the quiz landing buttons");
      }
      assert.equal(await article.locator('a[href^="/nurse"]').count(), 0, "the checkpoint has no advance link");
      const noteId = slide === 1 ? "nurse-entry-note" : "nurse-ad-note";
      assert.equal(await gate.locator(`#${noteId}`).innerText(), slide === 1 ? "3 short ads to open the gallery." : "Short ad first, then continue.");
      assert.equal(await offer.getAttribute("aria-describedby"), noteId);
      assert.equal(await offer.evaluate(node => node.closest('[data-google-interstitial]')?.getAttribute('data-google-interstitial')), "false");
      if (noFill && slide === 1) {
        await offer.click();
        await gate.getByRole("status").waitFor();
        assert.equal(await article.getAttribute("data-slide-gallery"), "1");
        await page.evaluate(() => {window.nurseNoFill = false;});
      }
      const {slotsBefore, visibleBefore} = await page.evaluate(() => ({
        slotsBefore: window.nurseAds.slots.length, visibleBefore: window.nurseAds.visible,
      }));
      await offer.click();
      await page.waitForFunction(n => window.nurseAds.slots.length === n, slotsBefore + 1);
      assert.deepEqual(await page.evaluate(() => {
        const {path, format} = window.nurseAds.slots.at(-1);
        return [path,format];
      }), ["/22677279144/rewarded", "REWARDED"]);
      await page.waitForFunction(n => window.nurseAds.visible === n, visibleBefore + 1);
      if (slide === 1) {
        const loading = intro.getByRole("button", {name:"Loading…", exact:true});
        assert.ok(await loading.isDisabled());
        assert.equal(await loading.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(99, 103, 113)");
        await page.evaluate(() => window.closeNurseAd(false));
        await offer.waitFor();
        assert.equal(await article.getAttribute("data-slide-gallery"), "1");
        await offer.click();
        await page.waitForFunction(n => window.nurseAds.visible === n, visibleBefore + 2);
        const entry = page.locator("[data-article-entry-progress]");
        await page.evaluate(() => window.closeNurseAd(true));
        for (const [count, button] of [[1, "Watch Ad"], [2, "Watch Final Ad"]]) {
          await entry.getByText(`Ads completed: ${count} of 3`, {exact: true}).waitFor();
          assert.equal(await article.getAttribute("data-slide-gallery"), "1");
          await entry.getByRole("button", {name: button, exact: true}).click();
          await page.waitForFunction(n => window.nurseAds.visible === n, visibleBefore + 2 + count);
          if (count === 1) await page.evaluate(() => window.closeNurseAd(true));
        }
      }
      await Promise.all([page.waitForURL(href), page.evaluate(() => window.closeNurseAd(true))]);
    }

    for (let index = 1; index <= 5; index++) {
      await assertSlide(index);
      const checkpoint = index === 1 || index % 5 === 0;
      const primary = index === 1 ? intro.getByRole("button", {name:landingCta, exact:true})
        : checkpoint ? article.getByRole("button", {name:"Next Page", exact:true}) : next;
      assert.equal(await primary.evaluate(node => node.closest('[data-google-interstitial]')?.getAttribute('data-google-interstitial')), "false");
      const buttonBox = await primary.boundingBox();
      assert.ok(buttonBox.height >= (index === 1 ? 72 : 76));
      if (index === 1) {
        const noteBox = await intro.locator("#nurse-entry-note").boundingBox();
        const cardBox = await intro.locator("[data-article-popup-card]").boundingBox();
        assert.ok(Math.abs((cardBox.x + cardBox.width / 2) - width / 2) <= 1, "the card is centered in the viewport");
        assert.ok(noteBox.y >= cardBox.y + cardBox.height, "the disclosure is outside the card");
        assert.ok(Math.abs(page.viewportSize().height - noteBox.y - noteBox.height - 10) <= 1, "the disclosure sits at the viewport bottom");
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the headline does not overflow");
        assert.equal(await primary.evaluate(node => getComputedStyle(node).animationName), "none", "reduced motion disables the pulse");
        assert.equal(await intro.getByRole("button").count(), 1);
      }
      const href = new URL(`/nurse/slide/${index + 1}${target.search}`, base);
      if (!checkpoint) assert.equal(new URL(await primary.getAttribute("href"), base).href, href.href);
      await advance(index, href.href);
      assert.equal(await page.locator("[data-rewarded-article-landing]").count(), 0, "the landing is only on slide one");
      assert.equal(documents, 1, "slide navigation uses the current document");
    }
    await assertSlide(6);
    await page.goBack();
    await assertSlide(5);
    await page.goForward();
    await assertSlide(6);
    assert.equal(documents, 1, "history traversal uses the current document");
    await page.reload();
    await assertSlide(6);

    const legacy = new URL("/nurse?story=41&utm_source=test", base);
    const beforeLegacy = documents;
    await page.goto(legacy.href);
    await page.waitForURL(new URL("/nurse/slide/41?utm_source=test", base).href);
    await assertSlide(41);
    assert.equal(documents, beforeLegacy + 1, "an old bookmark is normalised without a second document request");

    await page.goto(new URL("/nurse/slide/70", base).href);
    await assertSlide(70);
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots), []);
    await page.evaluate(() => {window.nurseNoFill = false;});
    await advance(70, new URL("/nurse", base).href, "Back to First Slide");
    await assertSlide(1);
    assert.deepEqual(errors, []);
    console.log(`/nurse ${width}px: ${noFill ? "no fill" : "reward and early close"}, no-refresh navigation, history, direct links, and legacy links passed`);
  } finally { await page.close(); }
}

async function assertNoOverlappingRewards() {
  const page = await browser.newPage({viewport:{width:320,height:568}, reducedMotion:"reduce"});
  try {
    await blockExternalScripts(page);
    await page.addInitScript(() => {
      const listeners = new Map();
      const slots = new Set();
      const state = window.nurseRace = {
        defined: 0, fetched: 0, shown: 0, blockedShows: 0, allowDestroy: false, current: null, previous: null,
        meta: 0, google: 0,
        overlay() {
          const element = document.createElement("ins");
          element.style.cssText = "position:fixed;inset:0;pointer-events:none";
          element.append(document.createElement("iframe"));
          document.body.append(element);
          return element;
        },
        emit(name, slot) { listeners.get(name)?.({slot}); },
      };
      window.fbq = (command, name) => { if (command === "trackCustom" && name === "QuizStart") state.meta++; };
      window.gtag = (command, name) => { if (command === "event" && name === "conversion") state.google++; };
      const service = {
        addEventListener(name, fn) { listeners.set(name, fn); },
        removeEventListener(name, fn) { if (listeners.get(name) === fn) listeners.delete(name); },
        getSlots() { return [...slots]; },
        refresh(requested) {
          if (requested.length !== 1 || !requested[0].registered) throw Error("Expected one registered rewarded slot");
          const [slot] = requested;
          state.fetched++;
          queueMicrotask(() => listeners.get("rewardedSlotReady")?.({slot, makeRewardedVisible() {
            if (document.querySelector("body > ins")) { state.blockedShows++; return false; }
            state.current = slot;
            slot.overlay = state.overlay();
            state.shown++;
            return true;
          }}));
        },
      };
      window.googletag = {
        cmd: { push(fn) { fn(); } },
        enums: { OutOfPageFormat: { REWARDED: "REWARDED" } },
        getConfig() { return {disableInitialLoad:true}; },
        pubads() { return service; },
        defineOutOfPageSlot(path) {
          const slot = { getAdUnitPath() { return path; }, addService() { return this; } };
          state.defined++;
          slots.add(slot);
          return slot;
        },
        display(slot) { slot.registered = true; },
        destroySlots(removed) {
          if (!state.allowDestroy) return false;
          for (const slot of removed) {
            slots.delete(slot);
            slot.overlay?.remove();
          }
          return true;
        },
      };
    });
    await page.goto(target.href);
    const intro = page.getByRole("region", {name:landingTitle,exact:true});
    const offer = intro.getByRole("button", {name:landingCta,exact:true});
    await intro.locator("[data-popup-resolved]").waitFor();
    await offer.waitFor();
    await page.evaluate(() => { window.nurseRace.foreign = window.nurseRace.overlay(); });
    await offer.click();
    await intro.getByRole("status").filter({hasText:"still open or closing"}).waitFor();
    assert.equal(await page.evaluate(() => window.nurseRace.defined), 0, "a visible foreign fullscreen overlay blocks the slot request");
    await page.evaluate(() => window.nurseRace.foreign.remove());
    await offer.evaluate(button => { button.click(); button.click(); });
    await page.waitForFunction(() => window.nurseRace.shown === 1);
    await page.evaluate(() => {
      const race = window.nurseRace;
      race.previous = race.current;
      race.emit("rewardedSlotClosed", race.previous);
    });
    await intro.getByRole("status").filter({hasText:"wasn’t completed"}).waitFor();
    await offer.click();
    await intro.getByRole("status").filter({hasText:"still open or closing"}).waitFor();
    assert.equal(await page.evaluate(() => window.nurseRace.defined), 1, "a refused cleanup must not open a second slot");
    await page.evaluate(() => {
      const race = window.nurseRace;
      race.previous.overlay.remove();
      race.allowDestroy = true;
    });
    await offer.click();
    await page.waitForFunction(() => window.nurseRace.shown === 2);
    assert.deepEqual(await page.evaluate(() => {
      const {defined, fetched, meta, google, blockedShows} = window.nurseRace;
      return [defined, fetched, meta, google, blockedShows];
    }), [2, 2, 2, 2, 0], "only one fetch and conversion per successfully shown slot, and no competing shows");
    await page.evaluate(() => {
      const race = window.nurseRace;
      race.emit("rewardedSlotClosed", race.previous);
      race.emit("rewardedSlotGranted", race.current);
    });
    assert.equal(page.url(), target.href, "a stale close or grant alone cannot advance the gallery");
    await page.evaluate(() => window.nurseRace.emit("rewardedSlotClosed", window.nurseRace.current));
    await page.locator("[data-article-entry-progress]").getByText("Ads completed: 1 of 3", {exact: true}).waitFor();
    assert.equal(page.url(), target.href, "the first successful reward stays on the opening page");
    console.log("/nurse: manual fetch, double tap, overlapping overlay, refused cleanup, stale events and grant-before-close passed.");
  } finally { await page.close(); }
}

async function assertNurseDemo(demoBase) {
  const page = await browser.newPage({ viewport: {width:390,height:844} });
  try {
    await page.goto(new URL("/nurse", demoBase).href);
    const intro = page.getByRole("region", {name:landingTitle, exact:true});
    await intro.locator("[data-popup-resolved]").waitFor();
    const offer = intro.getByRole("button", {name:landingCta,exact:true});
    const mock = page.getByRole("dialog", { name: "Rewarded ad preview" });
    assert.notEqual(await offer.evaluate(el => getComputedStyle(el).animationName), "none");
    await page.mouse.click(4, 4);
    await intro.locator("#nurse-entry-note").click();
    assert.equal(await mock.count(), 0);
    assert.ok(await offer.isEnabled(), "the backdrop and disclosure do not start an ad");
    await intro.getByRole("heading", {name:landingTitle,exact:true}).click();
    await mock.waitFor();
    assert.equal(await intro.locator("button").evaluate(el => getComputedStyle(el).animationName), "none");
    await mock.getByRole("button", {name:"Close early"}).click();
    await intro.getByRole("status").waitFor();
    assert.ok(await offer.isEnabled(), "an early close keeps the landing and lets the visitor retry");
    await offer.click();
    await mock.getByRole("button", {name:"Complete demo ad"}).click();
    const entry = page.locator("[data-article-entry-progress]");
    for (const [count, button] of [[1, "Watch Ad"], [2, "Watch Final Ad"]]) {
      await entry.getByText(`Ads completed: ${count} of 3`, {exact: true}).waitFor();
      await entry.getByRole("button", {name:button, exact:true}).click();
      await mock.getByRole("button", {name:"Complete demo ad"}).click();
    }
    await page.locator('[data-slide-gallery="2"]').waitFor();
    const campaign = new URL("/nurse?utm_source=demo&fbclid=demo", demoBase);
    await page.goto(campaign.href);
    await offer.click();
    await mock.getByRole("button", {name:"Complete demo ad"}).click();
    await entry.getByRole("heading", {name:"2 more ads required to start", exact:true}).waitFor();
    assert.equal(await entry.getByRole("progressbar").getAttribute("value"), "1");
    assert.equal(await mock.count(), 0, "the next ad waits for its own button");
    assert.equal(await page.locator('[data-slide-gallery="2"]').count(), 0);
    await entry.getByRole("button", {name:"Watch Ad", exact:true}).click();
    await mock.getByRole("button", {name:"Close early"}).click();
    await page.getByRole("status").filter({hasText:"wasn’t completed"}).waitFor();
    assert.equal(await entry.getByRole("progressbar").getAttribute("value"), "1");
    await entry.getByRole("button", {name:"Watch Ad", exact:true}).click();
    await mock.getByRole("button", {name:"Complete demo ad"}).click();
    await entry.getByRole("heading", {name:"1 more ad required to start", exact:true}).waitFor();
    assert.equal(await entry.getByRole("progressbar").getAttribute("value"), "2");
    await page.reload();
    await entry.getByRole("button", {name:"Watch Final Ad", exact:true}).click();
    await mock.getByRole("button", {name:"Complete demo ad"}).click();
    await page.waitForURL(new URL("/nurse/slide/2?utm_source=demo&fbclid=demo", demoBase).href);
    assert.equal(await entry.count(), 0);
    assert.equal(await mock.count(), 0);
    const first = new URL("/nurse/slide/50?utm_source=demo", demoBase);
    const next = new URL("/nurse/slide/51?utm_source=demo", demoBase);
    let documents = 0;
    page.on("request", request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    });
    await page.goto(first.href);
    const button = page.getByRole("button", { name: "Next Page", exact: true });
    assert.equal(await mock.count(), 0);
    await button.click();
    await mock.waitFor();
    assert.equal(page.url(), first.href);
    await mock.getByRole("button", {name:"Close early"}).click();
    await page.getByRole("status").getByText("The ad wasn’t completed.", {exact:false}).waitFor();
    assert.equal(page.url(), first.href);
    await button.click();
    await mock.waitFor();
    await Promise.all([page.waitForURL(next.href), mock.getByRole("button", {name:"Complete demo ad"}).click()]);
    await page.locator('[data-slide-gallery="51"]').waitFor();
    assert.equal(await mock.count(), 0);
    assert.equal(documents, 1);
    console.log("/nurse demo: three-ad direct and campaign entry, reload recovery, and slide progression passed");
  } finally { await page.close(); }
}

try {
  await assertGumGumTag();
  await run(390, false);
  await run(1280, true);
  await assertNoOverlappingRewards();
  if (process.env.NURSE_TEST_DEMO_URL) await assertNurseDemo(process.env.NURSE_TEST_DEMO_URL);
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: "reduce" });
  await blockExternalScripts(page);
  await page.goto(new URL("/nurse", base).href);
  assert.ok(await page.locator('[data-slide-gallery="1"]').isVisible());
  assert.equal(await page.getByRole("dialog").count(), 0, "the first paint is a page, not an overlay");
  await page.getByRole("button", {name:landingCta, exact:true}).click();
  assert.ok(await page.locator('[data-slide-gallery="1"]').isVisible(), "without JavaScript a click cannot bypass the reward");
  assert.equal(await page.locator('[data-slide-gallery] a[href^="/nurse"]').count(), 0);
  await page.goto(new URL("/nurse/slide/2", base).href);
  assert.ok(await page.locator('[data-slide-gallery="2"]').isVisible());
  await page.getByRole("link", { name: "Next Page", exact: true }).click();
  assert.ok(await page.locator('[data-slide-gallery="3"]').isVisible());
  await page.close();
  console.log("/nurse: all 70 slides prerendered; ungated links work without JavaScript");
} finally { await browser.close(); }
