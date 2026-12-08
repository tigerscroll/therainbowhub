import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const base = new URL(process.env.NURSE_TEST_URL ?? "http://localhost:3198");
const gallery = JSON.parse(readFileSync("data/galleries/hospice-nurses.json", "utf8"));
const target = new URL("/nurse?fbclid=example&utm_source=test", base);
const presageUrl = "https://mwtw.presage.io/v1/tag.js";
const gumgumUrl = "https://js.gumgum.com/services.js";
const siteCcid = "CC-EF4723FCDA85";
const slideCcid = "CC-4B6E5459AF96";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });

function assertNoVendorTags(html, path) {
  const tags = html.match(/<(?:script|link)\b[^>]*>/g) ?? [];
  assert.ok(tags.every(tag => !tag.includes(presageUrl) && !tag.includes(gumgumUrl)), `${path} does not load or preload either vendor`);
}

const rootHtml = readFileSync("out/nurse.html", "utf8");
assert.match(rootHtml, /data-slide-gallery="1"/);
assert.doesNotMatch(rootHtml, /data-nurse-landing|data-nurse-popup-dialog/);
assertNoVendorTags(rootHtml, "/nurse");

for (const item of gallery.items) {
  const path = `out/nurse/slide/${item.number}.html`;
  const html = readFileSync(path, "utf8");
  assert.ok(html.includes(`data-slide-gallery="${item.number}"`), `${path} renders the right slide at first paint`);
  assert.ok(html.includes(item.image.src));
  assertNoVendorTags(html, path);
  assert.equal(html.includes(`data-nurse-reward="${item.number}"`), item.number === 1 || item.number % 5 === 0);
  const article = html.match(/<article\b[^>]*data-slide-gallery="\d+"[^>]*>(.*?)<\/article>/s)?.[1] ?? "";
  assert.match(article, /<div\b[^>]*data-nurse-media[^>]*>\s*<img\b[^>]*>[\s\S]*?<\/div>\s*<p\b/);
}

for (const path of ["index.html", "intelligence.html", "fr/intelligence.html", "fr.html", "404.html"]) {
  assertNoVendorTags(readFileSync(`out/${path}`, "utf8"), path);
}

async function mockExternalScripts(page) {
  const requests = [];
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === presageUrl || url === gumgumUrl) {
      requests.push(url);
      return route.fulfill({
        contentType: "application/javascript",
        body: url === presageUrl ? "(window.presageRuns ??= []).push(document.currentScript.dataset.ccid);"
          : "(window.gumgumRuns ??= []).push(window.ggv2id);",
      });
    }
    return new URL(url).origin === base.origin ? route.continue() : route.abort();
  });
  return requests;
}

async function assertConsentGate() {
  const page = await browser.newPage();
  try {
    const requests = await mockExternalScripts(page);
    await page.addInitScript(() => {
      let notify;
      window.__tcfapi = (command, version, listener) => {
        if (command === "addEventListener" && version === 2) notify = listener;
      };
      window.publishTcData = data => {
        window.googlefc.callbackQueue.splice(0).forEach(entry => entry.CONSENT_DATA_READY?.());
        if (!notify) throw Error("No TCF listener registered");
        notify(data, true);
      };
    });
    const ready = () => page.waitForFunction(() => window.googlefc?.callbackQueue?.length > 0);
    await page.goto(new URL("/nurse/slide/1", base).href);
    await ready();
    assert.deepEqual(requests, [], "no vendor requests before a consent decision");

    const data = {
      listenerId: 1, cmpStatus: "loaded", eventStatus: "useractioncomplete", gdprApplies: true, tcString: "test-only",
      purpose: {consents: Object.fromEntries([1, 2, 3, 4, 7, 9, 10].map(purpose => [purpose, true]))},
      vendor: {consents: {31: true, 61: true}},
    };
    const publish = payload => page.evaluate(value => window.publishTcData(value), payload);
    await publish({...data, eventStatus: "cmpuishown"});
    await publish({...data, gdprApplies: false});
    await publish({...data, vendor: {consents: {}}});
    assert.deepEqual(requests, [], "banner, out-of-scope, and rejected events do not authorize vendors");

    const gumgumOnly = {...data, vendor: {consents: {61: true}}};
    await publish(gumgumOnly);
    await page.waitForFunction(() => window.gumgumRuns?.length === 1);
    assert.deepEqual(requests, [gumgumUrl]);
    assert.deepEqual(await page.evaluate(() => window.gumgumRuns), ["r17tdxya"]);

    await publish(data);
    await page.waitForFunction(() => window.presageRuns?.length === 2);
    const article = page.locator("[data-slide-gallery]");
    assert.equal(await article.locator(`:scope > [data-nurse-media] + script[data-ccid="${slideCcid}"] + p`).count(), 1);
    assert.deepEqual(await page.evaluate(() => [...window.presageRuns].sort()), [slideCcid, siteCcid]);
    await publish(data);
    assert.equal(await page.locator(`script[src="${presageUrl}"]`).count(), 2, "repeated consent events do not reinsert Presage");
    assert.equal(await page.locator(`script[src="${gumgumUrl}"]`).count(), 1, "repeated consent events do not reinsert GumGum");

    const reload = page.waitForNavigation();
    await publish(gumgumOnly);
    await reload;
    await ready();
    await publish({...gumgumOnly, eventStatus: "tcloaded"});
    await page.waitForFunction(() => window.gumgumRuns?.length === 1);
    assert.equal(await page.locator(`script[src="${presageUrl}"]`).count(), 0, "revoked Ogury stays off after reload");

    await page.goto(new URL("/fr/intelligence", base).href);
    await ready();
    await publish({...data, eventStatus: "tcloaded"});
    await page.waitForFunction(() => window.presageRuns?.length === 1 && window.gumgumRuns?.length === 1);
    assert.deepEqual(await page.evaluate(() => window.presageRuns), [siteCcid]);
    console.log("Consent gate: pending, denied, per-vendor grants, slide placement, saved consent and revocation passed");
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
    const requests = await mockExternalScripts(page);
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
    assert.equal(await page.getByRole("dialog").count(), 0);
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots), [], "nothing is requested before opt-in");

    async function assertSlide(index) {
      await page.locator(`[data-slide-gallery="${index}"]`).waitFor();
      const item = gallery.items[index - 1];
      assert.equal(await article.locator("h1").innerText(), item.title);
      assert.equal(await article.locator("img").getAttribute("src"), item.image.src);
      const copy = article.locator(":scope > p");
      assert.equal(await copy.count(), 1);
      if (index === 1) {
        assert.ok(await copy.isHidden(), "the landing displays no subtitle");
        assert.equal(await copy.textContent(), "");
      } else {
        assert.equal(await copy.innerText(), item.paragraphs[0]);
      }
      assert.deepEqual(requests, [], "neither vendor is contacted on slides without a CMP decision");
    }

    async function advance(slide, href, label = slide === 1 ? "See The Signs" : "Next Page") {
      const offer = article.getByRole("button", {name: label, exact: true});
      if (slide !== 1 && slide % 5 !== 0) {
        assert.equal(await offer.count(), 0);
        await Promise.all([page.waitForURL(href), next.click()]);
        return;
      }
      await offer.waitFor();
      assert.equal(await article.getByRole("link").count(), 0, "the checkpoint has no advance link");
      assert.equal(await article.locator("#nurse-ad-note").innerText(), "Short ad first, then continue.");
      assert.equal(await offer.getAttribute("aria-describedby"), "nurse-ad-note");
      assert.equal(await offer.getAttribute("data-google-interstitial"), "false");
      if (noFill && slide === 1) {
        await offer.click();
        await article.getByRole("status").waitFor();
        assert.equal(await article.getAttribute("data-slide-gallery"), "1");
        await page.evaluate(() => {window.nurseNoFill = false;});
      }
      const {slotsBefore, visibleBefore} = await page.evaluate(() => ({
        slotsBefore: window.nurseAds.slots.length, visibleBefore: window.nurseAds.visible,
      }));
      if (slide === 1) await article.locator("[data-nurse-media] img").click({position:{x:12,y:12}});
      else await offer.click();
      await page.waitForFunction(n => window.nurseAds.slots.length === n, slotsBefore + 1);
      assert.deepEqual(await page.evaluate(() => {
        const {path, format} = window.nurseAds.slots.at(-1);
        return [path,format];
      }), ["/22677279144/rewarded", "REWARDED"]);
      await page.waitForFunction(n => window.nurseAds.visible === n, visibleBefore + 1);
      if (slide === 1) {
        const loading = article.getByRole("button", {name:"Loading…", exact:true});
        assert.ok(await loading.isDisabled());
        assert.equal(await loading.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(99, 103, 113)");
        await page.evaluate(() => window.closeNurseAd(false));
        await offer.waitFor();
        assert.equal(await article.getAttribute("data-slide-gallery"), "1");
        await offer.click();
        await page.waitForFunction(n => window.nurseAds.visible === n, visibleBefore + 2);
      }
      await Promise.all([page.waitForURL(href), page.evaluate(() => window.closeNurseAd(true))]);
    }

    for (let index = 1; index <= 5; index++) {
      await assertSlide(index);
      const checkpoint = index === 1 || index % 5 === 0;
      const primary = checkpoint ? article.getByRole("button", {name:index === 1 ? "See The Signs" : "Next Page", exact:true}) : next;
      assert.equal(await primary.getAttribute("data-google-interstitial"), "false");
      const buttonBox = await primary.boundingBox();
      assert.ok(buttonBox.height >= (index === 1 ? 72 : 76));
      if (index === 1) {
        const titleBox = await article.locator("h1").boundingBox();
        const media = article.locator("[data-nurse-media]");
        const imageBox = await media.locator("img").boundingBox();
        const articleBox = await article.boundingBox();
        const noteBox = await article.locator("#nurse-ad-note").boundingBox();
        assert.ok(imageBox.y + imageBox.height <= titleBox.y, "the photo is the landing header");
        assert.ok(titleBox.y + titleBox.height <= buttonBox.y, "the button is below the title");
        assert.equal(await media.evaluate(node => getComputedStyle(node).borderRadius), "0px");
        assert.equal(await media.locator("img").evaluate(node => getComputedStyle(node).borderRadius), "0px");
        assert.ok(Math.abs((buttonBox.x + buttonBox.width / 2) - (imageBox.x + imageBox.width / 2)) <= 1,
          "the button and photo share a centre line");
        assert.ok(noteBox.y >= buttonBox.y + buttonBox.height, "the ad note stays below the button");
        assert.ok(Math.abs(page.viewportSize().height - (noteBox.y + noteBox.height)) <= 15,
          "the ad note is at the bottom of the first viewport");
        if (width === 390) {
          assert.ok(Math.abs(imageBox.x - articleBox.x) <= 1 && Math.abs(imageBox.width - articleBox.width) <= 1,
            "the image reaches both article edges on mobile");
          assert.equal(await article.locator("h1").evaluate(node => getComputedStyle(node).fontSize), "26px");
          assert.equal(await primary.evaluate(node => getComputedStyle(node).fontSize), "22px");
          assert.equal(await article.locator("#nurse-ad-note").evaluate(node => getComputedStyle(node).fontSize), "12px");
        }
        assert.equal(await primary.evaluate(node => getComputedStyle(node).animationName), "none", "reduced motion disables the pulse");
        assert.equal(await article.locator("button").count(), 1);
      }
      const href = new URL(`/nurse/slide/${index + 1}?fbclid=example&utm_source=test`, base);
      if (!checkpoint) assert.equal(new URL(await primary.getAttribute("href"), base).href, href.href);
      await advance(index, href.href);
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

async function assertNurseDemo(demoBase) {
  const page = await browser.newPage({ viewport: {width:390,height:844} });
  try {
    await page.goto(new URL("/nurse", demoBase).href);
    const hero = page.getByRole("button", {name:"See The Signs", exact:true});
    await page.waitForFunction(() => document.querySelector('[data-slide-gallery="1"] [data-nurse-cta]')?.getAnimations().length > 0);
    assert.equal(await hero.evaluate(node => getComputedStyle(node).animationIterationCount), "2");
    await page.emulateMedia({reducedMotion:"reduce"});
    assert.equal(await hero.evaluate(node => getComputedStyle(node).animationName), "none");
    const first = new URL("/nurse/slide/50?utm_source=demo", demoBase);
    const next = new URL("/nurse/slide/51?utm_source=demo", demoBase);
    let documents = 0;
    page.on("request", request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    });
    await page.goto(first.href);
    const button = page.getByRole("button", { name: "Next Page", exact: true });
    const mock = page.getByRole("dialog", { name: "Rewarded ad preview" });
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
    console.log("/nurse demo: visible ad, early close, reward, and no-refresh progression passed");
  } finally { await page.close(); }
}

try {
  await assertConsentGate();
  await run(390, false);
  await run(1280, true);
  if (process.env.NURSE_TEST_DEMO_URL) await assertNurseDemo(process.env.NURSE_TEST_DEMO_URL);
  const page = await browser.newPage({ javaScriptEnabled: false });
  await mockExternalScripts(page);
  await page.goto(new URL("/nurse", base).href);
  assert.ok(await page.locator('[data-slide-gallery="1"]').isVisible());
  assert.ok(await page.getByRole("button", {name:"See The Signs", exact:true}).isDisabled());
  assert.equal(await page.locator("[data-slide-gallery] a").count(), 0);
  await page.goto(new URL("/nurse/slide/2", base).href);
  assert.ok(await page.locator('[data-slide-gallery="2"]').isVisible());
  await page.getByRole("link", { name: "Next Page", exact: true }).click();
  assert.ok(await page.locator('[data-slide-gallery="3"]').isVisible());
  await page.close();
  console.log("/nurse: all 70 slides prerendered; ungated links work without JavaScript");
} finally { await browser.close(); }
