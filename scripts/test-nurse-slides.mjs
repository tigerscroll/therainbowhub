import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const base = new URL(process.env.NURSE_TEST_URL ?? "http://localhost:3198");
const target = new URL("/nurse?fbclid=example&utm_source=test", base);
const gallery = JSON.parse(readFileSync("data/galleries/hospice-nurses.json", "utf8"));
const adsEnabled = gallery.gallery.rewardedSlides === true;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });

async function run(width, outcome) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
  const errors = [];
  let documents = 0;
  try {
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    });
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.addInitScript(failFirst => {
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
          return window.nurseAds.slots.length <= failFirst ? null : slot;
        },
      };
    }, outcome === "no-fill" ? 3 : outcome === "retry" ? 2 : 0);

    const nextImage = gallery.items[1].image.src;
    const preloadedImage = page.waitForEvent("requestfinished", { predicate: request => new URL(request.url()).pathname === nextImage });
    await page.goto(target.href);
    await preloadedImage;
    const article = page.locator("[data-slide-gallery]");
    const seeSigns = article.getByRole(adsEnabled ? "button" : "link", { name: "See Signs", exact: true });
    const seeSignsLink = article.getByRole("link", { name: "See Signs", exact: true });
    const adButton = article.getByRole("button", { name: "Next Slide", exact: true });
    const nextLink = article.getByRole("link", { name: "Next Slide", exact: true });
    const adNote = article.getByText(gallery.landing.adNote, { exact: true });

    async function assertSlide(index) {
      await page.locator(`[data-slide-gallery="${index}"]`).waitFor();
      const item = gallery.items[index - 1];
      assert.equal(await article.locator("h1").innerText(), index === 1 ? gallery.landing.title : item.title);
      assert.equal(await article.locator("img").getAttribute("src"), item.image.src);
      assert.equal(await article.locator(":scope > p").count(), index === 1 ? 0 : 1);
      if (index !== 1) assert.equal(await article.locator(":scope > p").innerText(), item.paragraphs[0]);
    }

    await assertSlide(1);
    assert.equal(await page.getByRole("dialog").count(), 0);
    assert.equal(await page.locator("html").getAttribute("data-nurse-popup"), null);
    assert.equal(await page.evaluate(() => window.nurseAds.slots.length), 0, "no ad before clicking");
    assert.equal(await adNote.isVisible(), adsEnabled);
    const [buttonBox, imageBox, titleBox] = await Promise.all([
      seeSigns.boundingBox(), article.locator("img").boundingBox(), article.locator("h1").boundingBox(),
    ]);
    assert.equal(buttonBox.height, 88);
    const seeSignsArrow = seeSigns.locator("svg");
    const labelGroup = seeSigns.locator(":scope > span");
    const [arrowBox, groupBox, textBox] = await Promise.all([
      seeSignsArrow.boundingBox(), labelGroup.boundingBox(), labelGroup.locator("span").boundingBox(),
    ]);
    assert.equal(arrowBox.width, 26);
    assert.equal(await seeSignsArrow.getAttribute("stroke-width"), "2.75");
    assert.ok(Math.abs(arrowBox.y + arrowBox.height / 2 - textBox.y - textBox.height / 2) < 1, "the arrow and text are vertically aligned");
    assert.ok(Math.abs(groupBox.x + groupBox.width / 2 - buttonBox.x - buttonBox.width / 2) < 1, "the text and arrow are centered together");
    assert.equal(buttonBox.width, Math.min(width - (width <= 360 ? 42 : 50), 504));
    assert.match(await seeSigns.evaluate(el => getComputedStyle(el).backgroundImage), /rgb\(201, 42, 57\)/);
    assert.ok(Math.abs(buttonBox.x + buttonBox.width / 2 - imageBox.x - imageBox.width / 2) < 1);
    assert.ok(Math.abs(titleBox.x + titleBox.width / 2 - imageBox.x - imageBox.width / 2) < 1);
    assert.ok(imageBox.y + imageBox.height < titleBox.y && titleBox.y + titleBox.height < buttonBox.y, "the image, heading, and CTA are in that order");
    assert.ok(Math.abs(imageBox.y - (await article.boundingBox()).y) <= 2, "the image starts at the top of the lander");
    assert.equal(await article.locator("img").evaluate(el => getComputedStyle(el).borderRadius), width <= 700 ? "0px" : "0px 0px 10px 10px");
    if (width < 700) {
      assert.equal(imageBox.x, 0);
      assert.equal(imageBox.width, width);
      assert.equal(await article.evaluate(el => getComputedStyle(el).borderTopWidth), "0px");
    }
    await article.locator("img").click({ position: { x: 12, y: 12 } });
    assert.equal(await page.evaluate(() => window.nurseAds.slots.length), 0, "only the CTA can start a rewarded ad");

    const limit = outcome === "complete" ? gallery.items.length : 2;
    let requests = 0;
    let starts = 0;
    for (let index = 1; index < limit; index++) {
      if (index === 2 && width < 700) {
        assert.equal((await nextLink.locator("svg").boundingBox()).width, 21);
        const box = await article.locator("img").boundingBox();
        assert.equal(box.x, 0);
        assert.equal(box.width, width, "later images still fill the phone viewport");
      }
      if (adsEnabled && (index === 1 || index % 5 === 0)) {
        const rewardAction = index === 1 ? seeSigns : adButton;
        assert.ok(await adNote.isVisible());
        assert.equal(await rewardAction.getAttribute("aria-describedby"), await adNote.getAttribute("id"));
        assert.equal(await article.getByRole("button").count(), 1, "no separate ad bypass button");
        assert.ok(await adNote.evaluate(el => {
          const style = getComputedStyle(el);
          return style.position === "fixed" && Math.abs(el.getBoundingClientRect().bottom - innerHeight) < 1;
        }), "the note stays at the bottom of the screen");
        await rewardAction.click();
        requests += outcome === "no-fill" || outcome === "retry" ? 3 : 1;
        await page.waitForFunction(count => window.nurseAds.slots.length === count, requests);
        if (outcome === "no-fill") {
          await article.getByRole("status").getByText("No ad is available right now. Please try again.").waitFor();
          await assertSlide(index);
          break;
        }
        if (outcome === "overlay") {
          await page.evaluate(() => {
            const overlay = document.createElement("div");
            overlay.id = "google_ads_iframe_test__container__";
            overlay.style.cssText = "position:fixed;inset:0;z-index:99999";
            document.body.append(overlay);
          });
        }
        await page.evaluate(() => window.nurseAdEvent("rewardedSlotReady", {
          makeRewardedVisible() { window.nurseAds.shown++; return true; },
        }));
        if (outcome === "overlay") {
          await rewardAction.waitFor();
          await assertSlide(index);
          assert.equal(await page.evaluate(() => window.nurseAds.shown), 0, "no show call while a fullscreen GPT ad is visible");
          assert.ok(await page.locator("#google_ads_iframe_test__container__").isVisible(), "the existing ad is not closed");
          await rewardAction.evaluate(el => el.click());
          assert.equal(await page.evaluate(() => window.nurseAds.slots.length), requests, "a second click cannot request another slot while the ad stays open");
          await page.locator("#google_ads_iframe_test__container__").evaluate(el => el.remove());
          await rewardAction.click();
          await page.waitForFunction(count => window.nurseAds.slots.length === count, ++requests);
          await page.evaluate(() => window.nurseAdEvent("rewardedSlotReady", {
            makeRewardedVisible() { window.nurseAds.shown++; return true; },
          }));
        }
        await page.waitForFunction(count => window.nurseAds.shown === count, ++starts);
        assert.equal(await page.evaluate(() => window.nurseAds.starts), starts);
        if (outcome !== "dismiss") await page.evaluate(() => window.nurseAdEvent("rewardedSlotGranted"));
        await assertSlide(index);
        await page.evaluate(() => window.nurseAdEvent("rewardedSlotClosed"));
        if (outcome === "dismiss") {
          await rewardAction.waitFor();
          await assertSlide(index);
          break;
        }
      } else {
        const link = index === 1 ? seeSignsLink : nextLink;
        assert.equal(await adNote.count(), 0);
        assert.equal(await link.getAttribute("data-google-interstitial"), "false");
        assert.equal(await page.evaluate(() => window.nurseAds.slots.length), requests);
        await link.click();
      }
      await assertSlide(index + 1);
    }
    assert.equal(requests, !adsEnabled ? 0 : outcome === "complete" ? 14 : outcome === "dismiss" ? 1 : outcome === "overlay" ? 2 : 3);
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
        await (index === 2 ? seeSignsLink : nextLink).click();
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
  const cases = adsEnabled ? [[390, "complete"], [1280, "dismiss"], [320, "no-fill"], [390, "retry"], [390, "overlay"]] : [[390, "complete"]];
  for (const [width, outcome] of cases) await run(width, outcome);
} finally { await browser.close(); }
