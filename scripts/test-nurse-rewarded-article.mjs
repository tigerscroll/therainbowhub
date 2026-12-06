import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright-core";

const base = new URL(process.env.NURSE_TEST_URL ?? "http://localhost:3198");
const gallery = JSON.parse(fs.readFileSync("data/galleries/hospice-nurses.json", "utf8"));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});

async function run(width, result) {
  const reducedMotion = result === "blocked";
  const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: reducedMotion ? "reduce" : "no-preference" });
  try {
    const page = await context.newPage();
    const errors = [];
    const startLogs = [];
    let documents = 0;
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.text().startsWith("[QuizStart]")) startLogs.push(message.text());
    });
    page.on("request", request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    });
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.addInitScript(result => {
      const listeners = new Map();
      window.nurseAds = { slots: [], shown: 0 };
      window.metaEvents = [];
      window.fbq = (...args) => window.metaEvents.push(args);
      const service = { addEventListener(name, callback) { listeners.set(name, callback); } };
      const emit = (name, props) => listeners.get(name)?.({ slot: window.nurseAds.slots.at(-1), ...props });
      window.nurseReady = () => emit("rewardedSlotReady", { makeRewardedVisible() {
        if (result === "blocked") return false;
        window.nurseAds.shown++;
        return true;
      } });
      window.nurseGrant = () => emit("rewardedSlotGranted");
      window.nurseClose = () => emit("rewardedSlotClosed");
      window.googletag = {
        cmd: { push(callback) { callback(); } },
        enums: { OutOfPageFormat: { INTERSTITIAL: "INTERSTITIAL", REWARDED: "REWARDED" } },
        pubads: () => service,
        display() {},
        enableServices() {},
        setConfig() {},
        destroySlots() { return true; },
        defineOutOfPageSlot(path, format) {
          const slot = { path, format, addService() { return this; } };
          window.nurseAds.slots.push(slot);
          return result === "no-fill" ? null : slot;
        },
      };
    }, result);

    const url = new URL("/nurse?utm_source=test&story=12&unlocked=true#hospice-nurses-70", base).toString();
    await page.goto(url);
    const hero = page.locator("[data-gallery-hero]");
    const body = page.locator("[data-gallery-body]");
    const image = hero.locator("img");
    const button = hero.getByRole("button", { name: gallery.landing.cta, exact: true });
    const note = hero.getByText(gallery.landing.adNote, { exact: true });
    const quizStarts = () => page.evaluate(() => window.metaEvents.filter(([, name]) => name === "QuizStart"));
    const overflow = () => page.locator("html").evaluate(el => getComputedStyle(el).overflowY);
    const assertScrollLocked = async () => {
      assert.equal(await overflow(), "hidden");
      await page.mouse.move(width / 2, 740);
      await page.mouse.wheel(0, 900);
      await page.keyboard.press("PageDown");
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(() => scrollY), 0, "wheel and keyboard scrolling cannot move the locked landing");
    };
    assert.equal(await page.getByRole("dialog").count(), 0);
    assert.equal(await hero.locator("h1").innerText(), gallery.landing.title);
    assert.equal(await hero.locator("img").getAttribute("src"), "/images/nurse/01.webp");
    assert.equal(await hero.locator("p").count(), 1, "only the ad disclosure appears on the hero");
    assert.equal(await body.locator("section").count(), 70);
    assert.equal(await body.locator("section img[loading=lazy]").count(), 69);
    assert.equal(await body.locator("section > h2").last().textContent(), gallery.items.at(-1).title);
    assert.equal(await body.locator("section > p").first().textContent(), gallery.items[0].paragraphs[0]);
    assert.equal(await body.isVisible(), false, "old slide URLs, query strings, fragments and scrolling cannot bypass the gate");
    const [buttonBox, imageBox, noteBox] = await Promise.all([button.boundingBox(), image.boundingBox(), note.boundingBox()]);
    assert.ok(buttonBox.y >= imageBox.y && buttonBox.y + buttonBox.height <= imageBox.y + imageBox.height, "the CTA overlays the photo");
    const buttonStyle = await button.evaluate(el => {
      const style = getComputedStyle(el);
      return {
        color: style.backgroundColor,
        animation: style.animationName,
        scales: el.getAnimations().flatMap(animation => animation.effect?.getKeyframes().map(frame => frame.transform) ?? []),
      };
    });
    assert.equal(buttonStyle.color, "rgb(200, 32, 44)");
    if (reducedMotion) assert.equal(buttonStyle.animation, "none");
    else {
      assert.match(buttonStyle.animation, /readMorePulse/);
      assert.ok(buttonStyle.scales.includes("scale(1.05)"), "the entire button scales during the pulse");
    }
    assert.ok(noteBox.y + noteBox.height >= 840 && noteBox.y + noteBox.height <= 845, "disclosure sits at the bottom of the first screen");
    assert.equal(await button.getAttribute("aria-describedby"), await note.getAttribute("id"));
    if (width < 700) assert.equal(imageBox.width, width);
    assert.equal(await page.locator(".site-footer").isVisible(), false, "the footer cannot receive focus off-screen while locked");
    await assertScrollLocked();
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots), [], "no preload");
    assert.deepEqual(await quizStarts(), []);
    await button.click();
    await page.waitForFunction(() => window.nurseAds.slots.length === 1);
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots.map(({ path, format }) => [path, format])), [["/22677279144/rewarded", "REWARDED"]]);
    assert.deepEqual(await quizStarts(), [], "clicking or requesting does not count");
    if (result !== "no-fill") await page.evaluate(() => window.nurseReady());
    if (result === "blocked" || result === "no-fill") {
      await page.getByRole("status").getByText("No ad is available right now. Please try again.").waitFor();
      assert.deepEqual(await quizStarts(), []);
      assert.deepEqual(startLogs, []);
      await assertScrollLocked();
      assert.equal(await body.isVisible(), false);
    } else {
      await page.waitForFunction(() => window.nurseAds.shown === 1);
      const event = [["trackCustom", "QuizStart"]];
      assert.deepEqual(await quizStarts(), event, "Meta event fires as soon as the ad starts");
      await page.evaluate(() => window.nurseReady());
      assert.deepEqual(await quizStarts(), event, "duplicate ready event cannot send another event");
      assert.deepEqual(startLogs, ["[QuizStart] Rewarded ad started; Meta event queued."]);
      if (result === "completed") {
        await page.evaluate(() => window.nurseGrant());
        assert.equal(await body.isVisible(), false, "the article remains hidden while the ad is open");
        assert.equal(await overflow(), "hidden", "a grant alone does not release the lock while the ad is open");
      }
      await page.evaluate(() => window.nurseClose());
      await button.waitFor();
      if (result === "completed") {
        await body.waitFor();
        await page.waitForFunction(() => scrollY >= 700);
        assert.notEqual(await overflow(), "hidden");
        assert.equal(await page.locator(".site-footer").isVisible(), true);
        const initialScroll = await page.evaluate(() => scrollY);
        await page.mouse.wheel(0, 400);
        await page.waitForFunction(initial => scrollY > initial + 150, initialScroll);
        assert.equal(await body.locator("img").first().evaluate(el => el.getBoundingClientRect().width), width);
        await button.scrollIntoViewIfNeeded();
        await button.click();
        await page.waitForFunction(() => scrollY >= 700);
      } else {
        await assertScrollLocked();
        assert.equal(await body.isVisible(), false);
      }
      assert.deepEqual(await quizStarts(), event, "grant, close, and scrolling emit nothing further");
    }
    assert.equal(await page.evaluate(() => window.nurseAds.slots.length), 1, "no second ad is requested");
    assert.equal(documents, 1);
    assert.equal(page.url(), url, "continued reading does not add pagination or change the URL");
    assert.deepEqual(errors, []);
    console.log(`/nurse ${width}px: ${result} passed`);
  } finally {
    await context.close();
  }
}

try {
  for (const [width, result] of [[390, "completed"], [390, "dismissed"], [1280, "no-fill"], [320, "blocked"]]) await run(width, result);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(new URL("/nurse", base).toString());
  assert.equal(await page.locator("[data-gallery-body] section > p").count(), 70, "all paragraphs are rendered in static HTML");
  assert.equal(await page.locator("[data-gallery-body]").isVisible(), false, "no JavaScript means no ad reward and no readable article");
  const structuredData = await page.locator('script[type="application/ld+json"]').evaluateAll(scripts => scripts.map(script => JSON.parse(script.textContent)).find(item => item["@type"] === "Article"));
  assert.equal(structuredData.isAccessibleForFree, false);
  assert.equal(await page.locator(`${structuredData.hasPart.cssSelector}[data-gallery-body]`).count(), 1);
  await context.close();
} finally {
  await browser.close();
}
