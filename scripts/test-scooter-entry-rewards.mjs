import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {chromium, webkit} from "playwright-core";

const base = process.env.ARTICLE_TEST_URL ?? "http://127.0.0.1:3220";
const beaches = process.argv.includes("--beaches");
const article = JSON.parse(readFileSync(new URL(beaches ? "../data/galleries/adult-only-beaches.json" : "../data/galleries/mobilityscooter.json", import.meta.url), "utf8"));
const url = new URL(`/${article.slug}${beaches ? "?utm" : "?utm&fbclid=demo"}`, base);
const copy = article.landing.rewardedPopup;
const browser = process.argv.includes("--webkit") ? await webkit.launch() : await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const page = await browser.newPage({viewport: {width: 390, height: 730}, isMobile: true, hasTouch: true});
const errors = [];
page.on("pageerror", error => errors.push(error.message));
await page.route("**/*", route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
await page.addInitScript(() => {
  const listeners = new Map();
  const state = {slots: [], current: null, noFill: false, emit(name, detail) {
    for (const callback of listeners.get(name) ?? []) callback({slot: this.current, ...detail});
  }};
  const pubads = {addEventListener(name, fn) {
    listeners.set(name, [...listeners.get(name) ?? [], fn]);
  }};
  window.scooterRewardTest = state;
  window.googletag = {
    cmd: {push(fn) { fn(); }},
    pubads: () => pubads,
    enums: {OutOfPageFormat: {REWARDED: "REWARDED", INTERSTITIAL: "INTERSTITIAL"}},
    defineOutOfPageSlot(path, format) {
      const slot = {path, format, addService() {return this;}};
      state.slots.push(slot);
      return slot;
    },
    display(slot) {
      state.current = slot;
      queueMicrotask(() => {
        if (state.noFill) state.emit("slotRenderEnded", {isEmpty: true});
        else state.emit("rewardedSlotReady", {makeRewardedVisible() {return true;}});
      });
    },
    destroySlots([slot]) {
      if (state.current === slot) state.current = null;
      return true;
    },
  };
});

try {
  const gallery = page.locator("[data-rewarded-gallery]");
  const popup = gallery.locator("[data-rewarded-article-landing]");
  const active = () => page.waitForFunction(() => window.scooterRewardTest.current !== null);
  const emit = name => page.evaluate(event => window.scooterRewardTest.emit(event), name);
  const slots = () => page.evaluate(() => window.scooterRewardTest.slots.map(({path, format}) => [path, format]));
  await page.goto(url.href);
  await gallery.locator("[data-popup-ready]").waitFor();
  const initial = popup.getByRole("button", {name: copy.cta, exact: true});
  assert.ok(await popup.getByRole("heading", {name: copy.title, exact: true}).isVisible());
  assert.ok(await popup.getByText(copy.intro, {exact: true}).isVisible());
  assert.ok(await popup.getByText("3 short ads to open the guide.", {exact: true}).isVisible());
  if (beaches) assert.equal(await popup.locator("img").count(), 0, "the English beaches popup has no age badge");
  else assert.equal(await popup.locator("img").getAttribute("src"), "/images/mobility-scooter-landing-icon.webp");
  assert.deepEqual(await slots(), []);

  await initial.click();
  await active();
  await emit("rewardedSlotGranted");
  assert.equal(await popup.locator("progress").count(), 0);
  await emit("rewardedSlotClosed");
  await popup.getByText("Ads completed: 1 of 3", {exact: true}).waitFor();
  assert.equal((await slots()).length, 1, "the next ad waits for a new click");

  const second = popup.getByRole("button", {name: "Watch Ad", exact: true});
  await page.evaluate(() => { window.scooterRewardTest.noFill = true; });
  await second.click();
  await popup.getByRole("status").waitFor();
  assert.equal(await popup.locator("progress").getAttribute("value"), "1");
  await page.evaluate(() => { window.scooterRewardTest.noFill = false; });
  await second.click();
  await active();
  await emit("rewardedSlotClosed");
  await second.waitFor();
  assert.equal(await popup.locator("progress").getAttribute("value"), "1");
  await second.click();
  await active();
  await emit("rewardedSlotGranted");
  await emit("rewardedSlotClosed");
  await popup.getByText("Ads completed: 2 of 3", {exact: true}).waitFor();
  assert.equal((await slots()).length, 4);

  await popup.getByRole("button", {name: "Watch Final Ad", exact: true}).click();
  await active();
  await emit("rewardedSlotGranted");
  assert.ok(await popup.getByText("Ads completed: 2 of 3", {exact: true}).isVisible());
  await emit("rewardedSlotClosed");
  await popup.waitFor({state: "hidden"});
  assert.ok(await gallery.getByRole("heading", {name: article.landing.title, exact: true}).isVisible());
  assert.equal(await gallery.locator("[data-gallery-body]").getAttribute("inert"), null);
  if (beaches) {
    for (const item of article.items) {
      const section = gallery.locator(`[id="${item.id}"]`);
      assert.equal(await section.locator("h2").innerText(), item.title);
      assert.deepEqual(await section.locator("p").allTextContents(), item.paragraphs);
    }
    assert.equal(await gallery.getByRole("navigation", {name: "In this guide"}).getByRole("link", {name: "Safety and booking checklist"}).getAttribute("href"), "#adult-only-beaches-43");
    assert.equal(await page.locator("video, #beaches-entry-play").count(), 0);
  }
  assert.deepEqual(await slots(), Array(5).fill(["/22677279144/rewarded", "REWARDED"]));
  assert.equal(page.url(), url.href);

  await page.goto(new URL(beaches ? "/beaches?fbclid=demo" : "/mobilityscooter?utm", base).href);
  await page.locator("[data-rewarded-gallery][data-popup-resolved]").waitFor();
  assert.equal(await popup.count(), 0, "visits without the configured campaign parameters see the article directly");
  assert.deepEqual(await slots(), []);
  assert.deepEqual(errors, []);
  console.log(`/${article.slug}: all three rewards wait for opt-in, grant and close; full article opens without interstitials.`);
} finally {
  await browser.close();
}
