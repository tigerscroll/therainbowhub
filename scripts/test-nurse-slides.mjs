import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const base = new URL(process.env.NURSE_TEST_URL ?? "http://localhost:3198");
const target = new URL("/nurse?fbclid=example&utm_source=test", base);
const gallery = JSON.parse(readFileSync("data/galleries/hospice-nurses.json", "utf8"));
const adsEnabled = gallery.gallery.rewardedSlides === true;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });

async function run(width, outcome) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  const errors = [];
  let documents = 0;
  try {
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    });
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.addInitScript(noFill => {
      const listeners = new Map();
      const service = {
        addEventListener(name, callback) { listeners.set(name, callback); },
        removeEventListener(name, callback) { if (listeners.get(name) === callback) listeners.delete(name); },
      };
      window.nurseAds = { slots: [], shown: 0, starts: 0 };
      window.fbq = (...args) => { if (args[0] === "trackCustom" && args[1] === "QuizStart") window.nurseAds.starts++; };
      window.nurseAdEvent = (name, props) => listeners.get(name)?.({ slot: window.nurseAds.slots.at(-1), ...props });
      window.googletag = {
        cmd: { push(callback) { callback(); } },
        enums: { OutOfPageFormat: { INTERSTITIAL: "INTERSTITIAL", REWARDED: "REWARDED" } },
        pubads: () => service,
        display() {}, enableServices() {}, setConfig() {}, destroySlots() { return true; },
        defineOutOfPageSlot(path, format) {
          const slot = { path, format, addService() { return this; } };
          window.nurseAds.slots.push(slot);
          return noFill ? null : slot;
        },
      };
    }, outcome === "no-fill");

    const nextImage = gallery.items[1].image.src;
    const preloadedImage = page.waitForEvent("requestfinished", { predicate: request => new URL(request.url()).pathname === nextImage });
    await page.goto(target.href);
    await preloadedImage;
    const article = page.locator("[data-slide-gallery]");
    const adButton = article.getByRole("button", { name: "Next Slide", exact: true });
    const nextLink = article.getByRole("link", { name: "Next Slide", exact: true });
    const adNote = article.getByText(gallery.landing.adNote, { exact: true });

    async function assertSlide(index) {
      await page.locator(`[data-slide-gallery="${index}"]`).waitFor();
      const item = gallery.items[index - 1];
      assert.equal(await article.locator("h1").innerText(), index === 1 ? gallery.landing.title : item.title);
      assert.equal(await article.locator("img").getAttribute("src"), item.image.src);
      assert.equal(await article.locator(":scope > p").count(), 1);
      assert.equal(await article.locator(":scope > p").innerText(), item.paragraphs[0]);
    }

    await assertSlide(1);
    assert.equal(await page.getByRole("dialog").count(), 0);
    assert.equal(await page.locator("html").getAttribute("data-nurse-popup"), null);
    assert.equal(await page.evaluate(() => window.nurseAds.slots.length), 0, "no ad before clicking");
    assert.equal(await adNote.isVisible(), adsEnabled);
    assert.ok((await (adsEnabled ? adButton : nextLink).boundingBox()).height >= 60);
    if (width < 700) {
      const box = await article.locator("img").boundingBox();
      assert.equal(box.x, 0);
      assert.equal(box.width, width);
      assert.ok(await page.locator(".site-footer").evaluate(el => el.getBoundingClientRect().top + scrollY >= innerHeight));
    }

    const limit = outcome === "complete" ? gallery.items.length : 6;
    let requests = 0;
    let starts = 0;
    for (let index = 1; index < limit; index++) {
      if (adsEnabled && (index === 1 || index % 5 === 0)) {
        assert.ok(await adNote.isVisible());
        assert.equal(await adButton.getAttribute("aria-describedby"), await adNote.getAttribute("id"));
        assert.equal(await article.getByRole("button").count(), 1, "no separate ad bypass button");
        assert.ok(await adNote.evaluate(el => {
          const style = getComputedStyle(el);
          return style.position === "fixed" && Math.abs(el.getBoundingClientRect().bottom - innerHeight) < 1;
        }), "the note stays at the bottom of the screen");
        await adButton.click();
        await page.waitForFunction(count => window.nurseAds.slots.length === count, ++requests);
        if (outcome === "no-fill") {
          await article.getByRole("status").getByText("No ad is available right now. Please try again.").waitFor();
          await assertSlide(index);
          break;
        }
        await page.evaluate(() => window.nurseAdEvent("rewardedSlotReady", {
          makeRewardedVisible() { window.nurseAds.shown++; return true; },
        }));
        await page.waitForFunction(count => window.nurseAds.shown === count, ++starts);
        assert.equal(await page.evaluate(() => window.nurseAds.starts), starts);
        if (outcome === "complete") await page.evaluate(() => window.nurseAdEvent("rewardedSlotGranted"));
        await assertSlide(index);
        await page.evaluate(() => window.nurseAdEvent("rewardedSlotClosed"));
        if (outcome === "dismiss") {
          await adButton.waitFor();
          await assertSlide(index);
          break;
        }
      } else {
        assert.equal(await adNote.count(), 0);
        assert.equal(await nextLink.getAttribute("data-google-interstitial"), "false");
        assert.equal(await page.evaluate(() => window.nurseAds.slots.length), requests);
        await nextLink.click();
      }
      await assertSlide(index + 1);
    }
    assert.equal(requests, !adsEnabled ? 0 : outcome === "complete" ? 14 : 1);
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots.map(({ path, format }) => [path, format])),
      Array.from({ length: requests }, () => ["/22677279144/rewarded", "REWARDED"]));
    assert.equal(documents, 1, "no document reloads when turning slides");
    assert.equal(new URL(page.url()).searchParams.get("utm_source"), "test");
    if (outcome === "complete") {
      await page.goBack();
      await assertSlide(limit - 1);
      await page.goForward();
      await assertSlide(limit);
      assert.equal(await adNote.count(), 0, "no ad after the final slide");
      await article.getByRole("link", { name: "Back to First Slide", exact: true }).click();
      await assertSlide(1);
      for (let index = 2; index <= 6; index++) {
        await nextLink.click();
        await assertSlide(index);
      }
      assert.equal(await page.evaluate(() => window.nurseAds.slots.length), requests, "completed checkpoints do not repeat on restart");
      const deepLink = new URL(target.href);
      deepLink.searchParams.set("story", "41");
      await page.goto(deepLink.href);
      await assertSlide(41);
      assert.equal(await page.evaluate(() => window.nurseAds.slots.length), 0);
    }
    assert.deepEqual(errors, []);
    console.log(`/nurse ${width}px: ${outcome}, ${requests} expected rewarded requests passed`);
  } finally { await page.close(); }
}

try {
  const cases = adsEnabled ? [[390, "complete"], [1280, "dismiss"], [320, "no-fill"]] : [[390, "complete"]];
  for (const [width, outcome] of cases) await run(width, outcome);
} finally { await browser.close(); }
