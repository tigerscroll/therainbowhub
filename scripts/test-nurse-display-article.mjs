import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = new URL(process.env.NURSE_TEST_URL ?? "http://localhost:3199");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});

try {
  for (const [width, manualLoad, query] of [[320, true, "?fbclid=test&utm_source=meta"], [1100, false, ""]]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.addInitScript(manualLoad => {
      const listeners = new Map();
      const slots = new Map();
      window.adCalls = { slots: [], fullscreen: [], refresh: [] };
      const emit = (event, detail) => { for (const listener of listeners.get(event) ?? []) listener(detail); };
      let rewarded;
      window.bonusAdEvent = (event, detail = {}) => emit(event, { slot: rewarded, makeRewardedVisible: () => true, ...detail });
      function fill(slot) {
        const isEmpty = slot.id.endsWith("-8");
        if (!isEmpty) {
          const wrapper = document.createElement("div");
          wrapper.style.cssText = "display:inline-block;width:300px;height:600px";
          const frame = document.createElement("iframe");
          frame.width = "300";
          frame.height = "600";
          frame.style.cssText = "display:block;border:0";
          wrapper.append(frame);
          document.getElementById(slot.id).append(wrapper);
        }
        emit("slotRenderEnded", { slot, isEmpty });
      }
      const service = {
        addEventListener(name, cb) { listeners.set(name, [...(listeners.get(name) ?? []), cb]); },
        removeEventListener(name, cb) { listeners.set(name, (listeners.get(name) ?? []).filter(listener => listener !== cb)); },
        refresh(list) { window.adCalls.refresh.push(...list.map(slot => slot.id)); list.filter(slot => slots.has(slot.id)).forEach(fill); },
      };
      window.googletag = {
        cmd: { push(callback) { callback(); } },
        getConfig() { return { disableInitialLoad: manualLoad }; },
        enums: { OutOfPageFormat: { REWARDED: "REWARDED" } },
        defineSlot(path, sizes, id) {
          const slot = { path, sizes, id, addService() { return this; } };
          slots.set(id, slot);
          window.adCalls.slots.push({ path, sizes, id });
          return slot;
        },
        defineOutOfPageSlot(path, format) {
          window.adCalls.fullscreen.push({ path, format });
          return rewarded = { id: "bonus-reward", addService() { return this; } };
        },
        display(id) { if (!manualLoad && slots.has(id)) fill(slots.get(id)); },
        destroySlots() { return true; },
        pubads: () => service,
      };
    }, manualLoad);

    await page.goto(new URL(`/nurse${query}`, base).href);
    const article = page.locator("[data-display-gallery]");
    assert(await article.locator("h1").isVisible());
    assert.equal(await page.locator("main.site-content").evaluate(main => getComputedStyle(main).backgroundColor), "rgb(244, 248, 248)");
    assert.equal(await article.locator("[data-gallery-body] section").count(), 70);
    assert.equal(await article.locator("[data-article-display]").count(), 10);
    assert((await article.locator("[data-article-display]").allTextContents()).every(text => text === ""));
    assert.equal(await page.locator("[data-rewarded-gallery], [data-nurse-popup-dialog]").count(), 0);
    const first = article.locator('[data-article-display="nurse-1"]');
    await first.locator("iframe").waitFor();
    const widthOfBody = (await article.locator("[data-gallery-body]").boundingBox()).width;
    const box = await first.locator(":scope > div").boundingBox();
    const creative = await first.locator("iframe").boundingBox();
    assert.equal(box.width, widthOfBody);
    assert.equal(creative.width, 300);
    assert.equal(creative.height, 600);
    assert.equal(creative.x - box.x, box.x + box.width - creative.x - creative.width);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const initial = await page.evaluate(() => window.adCalls);
    assert.equal(initial.slots.length, 1, "off-screen placements aren't requested on load");
    assert.deepEqual(initial.fullscreen, []);
    assert.deepEqual(initial.refresh, manualLoad ? ["article-display-nurse-1"] : []);
    assert.equal(initial.slots[0].path, "/22677279144/display");
    assert(initial.slots[0].sizes.some(([w, h]) => w === 300 && h === 600));
    assert(initial.slots[0].sizes.every(([w]) => w <= widthOfBody));
    assert.equal(initial.slots[0].sizes.some(([w, h]) => w === 336 && h === 280), !manualLoad);

    const bonus = article.locator("[data-article-bonus]");
    const button = bonus.getByRole("button", { name: /See Content.*Watch a short ad/ });
    const bonusContent = bonus.locator("[data-bonus-content]");
    assert(await button.isVisible());
    assert.equal(await bonusContent.evaluate(e => getComputedStyle(e).filter), "blur(5px)");
    assert.equal(await bonusContent.getAttribute("inert"), "");
    assert(await article.locator("#hospice-nurses-02").isVisible(), "main article stays available");
    const bonusBox = await bonus.boundingBox();
    const actionBox = await button.boundingBox();
    assert(Math.abs(bonusBox.x + bonusBox.width / 2 - actionBox.x - actionBox.width / 2) < 1);
    assert.equal(await button.evaluate(e => getComputedStyle(e).backgroundColor), "rgb(185, 28, 28)");
    await bonus.click({ position: { x: 6, y: 6 } });
    assert.deepEqual(await page.evaluate(() => window.adCalls.fullscreen), []);

    async function requestReward(count) {
      await button.click();
      await page.waitForFunction(count => window.adCalls.fullscreen.length === count, count);
      assert.deepEqual((await page.evaluate(() => window.adCalls.fullscreen)).at(-1), { path: "/22677279144/rewarded", format: "REWARDED" });
    }
    await requestReward(1);
    await page.evaluate(() => window.bonusAdEvent("slotRenderEnded", { isEmpty: true }));
    await bonus.getByText("Ad unavailable. Try again.").waitFor();
    assert.equal(await bonusContent.getAttribute("inert"), "");
    await requestReward(2);
    await page.evaluate(() => {window.bonusAdEvent("rewardedSlotReady");window.bonusAdEvent("rewardedSlotClosed");});
    await button.waitFor();
    assert.equal(await bonusContent.getAttribute("inert"), "");
    await requestReward(3);
    const yBeforeUnlock = await page.evaluate(() => scrollY);
    await page.evaluate(() => {window.bonusAdEvent("rewardedSlotReady");window.bonusAdEvent("rewardedSlotGranted");});
    assert.equal(await bonusContent.getAttribute("inert"), "");
    await page.evaluate(() => window.bonusAdEvent("rewardedSlotClosed"));
    await bonus.getByRole("heading", { name: "A family visit checklist" }).waitFor();
    assert.equal(await bonusContent.getAttribute("inert"), null);
    assert.equal(await page.evaluate(() => scrollY), yBeforeUnlock);

    const second = article.locator('[data-article-display="nurse-8"]');
    await second.scrollIntoViewIfNeeded();
    await second.and(page.locator("[data-empty]")).waitFor({ state: "attached" });
    assert.equal(await second.isVisible(), false);
    const scrolled = await page.evaluate(() => window.adCalls);
    assert.equal(scrolled.slots.length, 2);
    assert.equal(scrolled.fullscreen.length, 3, "scroll does not request any additional rewarded ads");
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log("Pass: lazy full-width /display slots, direct article, and one optional reward requested only by the central button. Verified no-fill, early close, grant-before-close and no scroll on unlock.");
} finally {
  await browser.close();
}
