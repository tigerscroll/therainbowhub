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

for (const item of gallery.items) {
  const path = item.number === 1 ? "out/nurse.html" : `out/nurse/slide/${item.number}.html`;
  const html = readFileSync(path, "utf8");
  assert.ok(html.includes(`data-slide-gallery="${item.number}"`), `${path} renders the right slide at first paint`);
  assert.ok(html.includes(item.image.src));
  assertNoVendorTags(html, path);
  const article = html.match(/<article\b[^>]*data-slide-gallery="\d+"[^>]*>(.*?)<\/article>/s)?.[1] ?? "";
  assert.match(article, /<img\b[^>]*>\s*<p\b/);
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
    await page.goto(new URL("/nurse", base).href);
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
    assert.equal(await article.locator(`:scope > img + script[data-ccid="${slideCcid}"] + p`).count(), 1);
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
      window.nurseAds = { slots: [], displayed: [], destroyed: 0 };
      window.nurseImpression = () => listeners.get("impressionViewable")?.({ slot: window.nurseAds.slots.at(-1) });
      window.googletag = {
        cmd: { push(callback) { callback(); } },
        enums: { OutOfPageFormat: { INTERSTITIAL: "INTERSTITIAL", REWARDED: "REWARDED" } },
        pubads: () => service,
        display(slot) { window.nurseAds.displayed.push(slot.path); },
        destroySlots() { window.nurseAds.destroyed++; return true; },
        defineOutOfPageSlot(path, format) {
          const slot = { path, format, addService() { return this; }, setConfig() {} };
          window.nurseAds.slots.push(slot);
          return noFill ? null : slot;
        },
      };
    }, noFill);

    await page.goto(target.href);
    const article = page.locator("[data-slide-gallery]");
    const next = page.getByRole("link", { name: "Next Slide", exact: true });
    assert.equal(await page.getByRole("dialog").count(), 0);
    assert.equal(await article.getByRole("button").count(), 0, "there is no rewarded gate");

    async function assertSlide(index) {
      await page.locator(`[data-slide-gallery="${index}"]`).waitFor();
      const item = gallery.items[index - 1];
      assert.equal(await article.locator("h1").innerText(), item.title);
      assert.equal(await article.locator("img").getAttribute("src"), item.image.src);
      assert.equal(await article.locator(":scope > p").count(), 1);
      assert.equal(await article.locator(":scope > p").innerText(), item.paragraphs[0]);
      assert.deepEqual(requests, [], "neither vendor is contacted on slides without a CMP decision");
    }

    async function assertSlot() {
      await page.waitForFunction(() => window.nurseAds.slots.length === 1);
      assert.deepEqual(await page.evaluate(() => window.nurseAds.slots.map(({path,format}) => [path,format])), [["/22677279144/display", "INTERSTITIAL"]]);
      assert.deepEqual(await page.evaluate(() => window.nurseAds.displayed), noFill ? [] : ["/22677279144/display"]);
    }

    for (let index = 1; index <= 5; index++) {
      await assertSlide(index);
      await assertSlot();
      assert.equal(await next.getAttribute("data-google-interstitial"), "true");
      assert.ok((await next.boundingBox()).height >= 76);
      const href = new URL(await next.getAttribute("href"), base);
      assert.equal(href.pathname, `/nurse/slide/${index + 1}`);
      assert.equal(href.searchParams.get("fbclid"), "example");
      assert.equal(href.searchParams.get("utm_source"), "test");
      if (!noFill) await page.evaluate(() => window.nurseImpression());
      await Promise.all([page.waitForURL(href.href), next.click()]);
      assert.equal(documents, index + 1, "each click creates a new document request");
    }
    await assertSlide(6);
    await page.reload();
    await assertSlide(6);
    await page.goBack();
    await assertSlide(5);

    const legacy = new URL("/nurse?story=41&utm_source=test", base);
    await page.goto(legacy.href);
    await page.waitForURL(new URL("/nurse/slide/41?utm_source=test", base).href);
    await assertSlide(41);

    await page.goto(new URL("/nurse/slide/70", base).href);
    await assertSlide(70);
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots), []);
    const restart = page.getByRole("link", { name: "Back to First Slide", exact: true });
    assert.equal(await restart.getAttribute("data-google-interstitial"), "false");
    await restart.click();
    await assertSlide(1);
    assert.deepEqual(errors, []);
    console.log(`/nurse ${width}px: ${noFill ? "no fill" : "single slot per document"}, native navigation, reload, and legacy links passed`);
  } finally { await page.close(); }
}

try {
  await assertConsentGate();
  await run(390, false);
  await run(1280, true);
  const page = await browser.newPage({ javaScriptEnabled: false });
  await mockExternalScripts(page);
  await page.goto(new URL("/nurse/slide/30", base).href);
  assert.ok(await page.locator('[data-slide-gallery="30"]').isVisible());
  await page.getByRole("link", { name: "Next Slide", exact: true }).click();
  assert.ok(await page.locator('[data-slide-gallery="31"]').isVisible());
  await page.close();
  console.log("/nurse: all 70 slides prerendered and slide links work without JavaScript");
} finally { await browser.close(); }
