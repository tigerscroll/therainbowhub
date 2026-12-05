import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright-core";

const base = new URL(process.env.NURSE_TEST_URL ?? "http://localhost:3198");
const gallery = JSON.parse(fs.readFileSync("data/galleries/hospice-nurses.json", "utf8"));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});

async function run({ width, noFill = false }) {
  const context = await browser.newContext({ viewport: { width, height: 844 } });
  try {
    const page = await context.newPage();
    const errors = [];
    const loadedImages = new Set();
    let documents = 0;
    page.on("pageerror", error => errors.push(error.message));
    page.on("requestfinished", request => {
      if (request.resourceType() === "image") loadedImages.add(new URL(request.url()).pathname);
    });
    page.on("request", request => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++;
    });
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.addInitScript(noFill => {
      const listeners = new Set();
      window.nurseAds = { slots: [], displays: 0, destroys: 0 };
      const service = {
        addEventListener(name, listener) { if (name === "impressionViewable") listeners.add(listener); },
        removeEventListener(name, listener) { if (name === "impressionViewable") listeners.delete(listener); },
      };
      window.nurseMockImpression = () => {
        const slot = window.nurseAds.slots.at(-1);
        listeners.forEach(listener => listener({ slot }));
      };
      window.googletag = {
        cmd: { push(callback) { callback(); } },
        enums: { OutOfPageFormat: { INTERSTITIAL: "INTERSTITIAL", REWARDED: "REWARDED" } },
        pubads: () => service,
        display() { window.nurseAds.displays++; },
        enableServices() {},
        setConfig() {},
        destroySlots() { window.nurseAds.destroys++; return true; },
        defineOutOfPageSlot(path, format) {
          const slot = { path, format, addService() { return this; }, setConfig() {} };
          window.nurseAds.slots.push(slot);
          return noFill ? null : slot;
        },
      };
    }, noFill);

    await page.goto(new URL("/nurse?utm_source=test&preview=1", base).toString());
    const article = page.locator("[data-slide-gallery]");
    await page.waitForFunction(() => window.nurseAds.slots.length === 1);
    assert.equal(await page.getByRole("dialog").count(), 0, "no start gate");
    assert.deepEqual(await article.evaluate(el => [...el.children].map(child => child.tagName)), ["H1", "IMG", "P", "A"]);
    const next = page.getByRole("link", { name: "Next Slide", exact: true });

    async function assertSlide(index) {
      await page.locator(`[data-slide-gallery="${index}"]`).waitFor();
      const expected = gallery.items[index - 1];
      assert.equal(await article.locator("img").getAttribute("src"), expected.image.src);
      await page.waitForFunction(src => {
        const image = document.querySelector("[data-slide-gallery] img");
        return image?.getAttribute("src") === src && image.complete && image.naturalWidth > 0;
      }, expected.image.src);
      assert.equal(await article.locator("h1").innerText(), index === 1 ? gallery.landing.title : expected.title);
      assert.equal(await article.locator(":scope > p").count(), 1);
      assert.equal(await article.locator(":scope > p").innerText(), expected.paragraphs[0]);
      assert.ok(await article.locator(":scope > p").evaluate(el => parseFloat(getComputedStyle(el).fontSize)) >= 18);
      assert.equal(await article.evaluate(el => el.scrollWidth <= el.clientWidth), true);
      if (width <= 700) {
        assert.ok(await page.locator(".site-footer").evaluate(el => el.getBoundingClientRect().top + scrollY >= innerHeight), "footer sits below the initial mobile viewport");
        const imageBox = await article.locator("img").boundingBox();
        assert.equal(imageBox.x, 0, "mobile images start at the screen edge");
        assert.equal(imageBox.width, width, "mobile images fill the viewport width");
        assert.ok((await article.locator(":scope > p").boundingBox()).x >= 16, "mobile text retains its gutter");
      }
      if (index < gallery.items.length) {
        const href = new URL(await next.getAttribute("href"), base);
        assert.equal(href.searchParams.get("utm_source"), "test");
        assert.equal(href.searchParams.get("preview"), "1");
        assert.equal(href.searchParams.get("story"), String(index + 1));
        assert.equal(await next.getAttribute("data-google-interstitial"), "true");
        assert.equal(await next.locator('svg[aria-hidden="true"]').count(), 1);
        assert.ok((await next.boundingBox()).height >= 60);
      }
    }

    for (let index = 1; index <= (noFill ? 3 : gallery.items.length); index++) {
      await assertSlide(index);
      if (index === 1) {
        const nextImage = gallery.items[index].image.src;
        await assert.doesNotReject(async () => {
          if (!loadedImages.has(nextImage)) {
            await page.waitForEvent("requestfinished", { predicate: request => new URL(request.url()).pathname === nextImage, timeout: 5_000 });
          }
        }, "the next image is loaded before clicking Next Slide");
      }
      if (index === gallery.items.length || (noFill && index === 3)) break;
      if (!noFill && [4, 35, 69].includes(index)) {
        const before = await page.evaluate(() => window.nurseAds.destroys);
        await page.evaluate(() => {
          const overlay = document.createElement("div");
          overlay.id = "fake-vignette";
          overlay.style.cssText = "position:fixed;inset:0;z-index:99999";
          document.body.append(overlay);
          window.nurseMockImpression();
        });
        await page.locator("#fake-vignette").click();
        assert.equal(await page.evaluate(() => window.nurseAds.destroys), before, "the ad stays open while it owns input");
        await page.locator("#fake-vignette").evaluate(node => node.remove());
        await next.click();
        assert.equal(await page.evaluate(() => window.nurseAds.destroys), before + 1, "the next genuine navigation re-arms just once");
      } else if (index === 1) {
        await next.press("Enter");
        await page.locator('[data-slide-gallery="2"]').waitFor();
        assert.equal(await article.locator("h1").getAttribute("tabindex"), null);
        assert.equal(await article.locator("h1").evaluate(el => el === document.activeElement), false, "keyboard navigation does not move focus to the heading");
      } else await next.click();
    }
    assert.equal(documents, 1, "slide navigation never requests a new document");
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots.map(({ path, format }) => [path, format])),
      Array.from({ length: noFill ? 1 : 4 }, () => ["/22677279144/display", "INTERSTITIAL"]));
    await page.goBack();
    await assertSlide(noFill ? 2 : 69);
    await page.goForward();
    await assertSlide(noFill ? 3 : 70);
    if (!noFill) {
      const restart = page.getByRole("link", { name: "Back to First Slide" });
      assert.equal(await restart.getAttribute("data-google-interstitial"), "false");
      await restart.click();
      await assertSlide(1);
      await page.goto(new URL("/nurse?utm_source=test&preview=1&story=41", base).toString());
      await assertSlide(41);
      await page.reload();
      await assertSlide(41);
    }
    assert.deepEqual(errors, []);
    console.log(`/nurse ${width}px: ${noFill ? "no-fill navigation" : "all 70 slides, Back/Forward, deep links and interstitial re-arm"} passed`);
  } finally {
    await context.close();
  }
}

try {
  await run({ width: 390 });
  await run({ width: 1280, noFill: true });
} finally {
  await browser.close();
}
