import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright-core";

const base = new URL(process.env.NURSE_TEST_URL ?? "http://localhost:3198");
const slug = process.env.REWARDED_ARTICLE_TEST_SLUG ?? "photo";
assert(["mobilityscooter", "dentalimplants", "hearingaids", "photo", "cat", "lifehacks"].includes(slug));
const gallery = JSON.parse(fs.readFileSync(`data/galleries/${slug}.json`, "utf8"));
const path = "/" + slug;
const mobilityLanding = slug === "mobilityscooter";
const quizLanding = mobilityLanding || slug === "lifehacks" || slug === "photo" || slug === "cat";
const entryRole = quizLanding ? "region" : "dialog";
const multiAdEntry = mobilityLanding || slug === "photo" || slug === "cat";
const needsUtm = true;
const sectionCount = gallery.items.length;
const paragraphs = gallery.items.flatMap(item => item.paragraphs);
const sourceCount = gallery.gallery.sources?.visible ? gallery.gallery.sources.links.length : 0;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});

async function run(width, result, directQuery = "?utm_source=google") {
  const reducedMotion = result === "blocked";
  const completeFirstAd = result === "completed" || result === "second-dismissed";
  const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: width <= 390, reducedMotion: reducedMotion ? "reduce" : "no-preference" });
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

    const url = new URL(result === "direct"
      ? path + directQuery
      : path + "?utm_source=test&story=12&unlocked=true&fbclid=example#" + gallery.items.at(-1).id, base).toString();
    await page.goto(url);
    const hero = page.locator("[data-gallery-hero]");
    const body = page.locator("[data-gallery-body]");
    const stepSections = gallery.items.filter(item => item.steps);
    if (result === "direct") {
      await page.locator("[data-rewarded-gallery][data-popup-resolved]").waitFor();
      assert.equal(await page.getByRole("dialog").count(), 0);
      if (quizLanding) assert.equal(await page.getByRole("region", {name: gallery.landing.rewardedPopup.title, exact:true}).count(), 0);
      assert.equal(await page.locator("[data-rewarded-gallery] button").count(), 0);
      assert.equal(await body.locator("section > p").count(), paragraphs.length);
      assert.equal(await body.locator("section a").count(), sourceCount);
      if (stepSections.length) {
        const contents = body.getByRole("navigation", { name: "In this guide" });
        assert.equal(await contents.getByRole("link").count(), stepSections.length + 1);
        await contents.getByRole("link", { name: stepSections[0].title }).click();
        assert.equal(new URL(page.url()).hash, "#" + stepSections[0].id);
        for (const item of stepSections) {
          const steps = body.locator("#" + item.id + " > ol > li");
          assert.equal(await steps.count(), item.steps.length);
          assert.deepEqual(await steps.locator("strong").allTextContents(), item.steps.map(step => step.title));
        }
      } else {
        assert.equal(await body.getByRole("navigation", {name: "In this guide"}).count(), 0);
      }
      await body.locator("h2").last().scrollIntoViewIfNeeded();
      assert.deepEqual(await page.evaluate(() => window.nurseAds.slots), []);
      assert.equal(await body.getAttribute("inert"), null);
      assert.deepEqual(errors, []);
      console.log(`${path} ${width}px: direct visit does not request an ad`);
      return;
    }
    const image = hero.locator("img");
    const dialog = quizLanding
      ? page.getByRole(entryRole, {name: gallery.landing.rewardedPopup.title, exact:true})
      : page.getByRole(entryRole);
    const card = dialog.locator("[data-article-popup-card]");
    const button = dialog.getByRole("button", { name: gallery.landing.rewardedPopup.cta, exact: true });
    const note = dialog.getByText(multiAdEntry ? "3 short ads to open the guide." : gallery.landing.rewardedPopup.adNote, { exact: true });
    const quizStarts = () => page.evaluate(() => window.metaEvents.filter(([, name]) => name === "QuizStart"));
    const assertArticleLocked = async () => {
      assert.equal(await body.getAttribute("inert"), "", "readers cannot interact with article content before the reward");
      assert.equal(await body.evaluate(el => getComputedStyle(el).display), quizLanding ? "none" : "block");
    };
    const overflow = () => page.locator("html").evaluate(el => getComputedStyle(el).overflowY);
    const assertScrollLocked = async () => {
      if (quizLanding) {
        assert.notEqual(await overflow(), "hidden", "the Intelligence-style landing leaves the page scrollable");
        return;
      }
      assert.equal(await overflow(), "hidden");
      await page.mouse.move(width / 2, 740);
      await page.mouse.wheel(0, 900);
      await page.keyboard.press("PageDown");
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(() => scrollY), 0, "wheel and keyboard scrolling cannot move the locked landing");
    };
    await dialog.waitFor();
    const headline = dialog.getByRole("heading", {name:gallery.landing.rewardedPopup.title, exact:true});
    assert.equal(await dialog.getByRole("button").count(), 1, "there is no dismiss button");
    assert.equal(await headline.innerText(), gallery.landing.rewardedPopup.title);
    const description = dialog.getByText(gallery.landing.rewardedPopup.intro, { exact: true });
    assert.ok(await headline.evaluate((el, min) => parseFloat(getComputedStyle(el).fontSize) >= min, quizLanding ? 25 : 30));
    assert.equal(await headline.evaluate(el => getComputedStyle(el).textWrapStyle), quizLanding ? "balance" : "auto");
    const descriptionStyle = await description.evaluate(el => {
      const style = getComputedStyle(el);
      return { color: style.color, size: parseFloat(style.fontSize), weight: style.fontWeight, wrap: style.textWrapStyle };
    });
    assert.equal(descriptionStyle.color, quizLanding ? "rgb(80, 84, 93)" : "rgb(52, 54, 61)");
    assert.equal(descriptionStyle.weight, quizLanding ? "400" : "500");
    assert.equal(descriptionStyle.wrap, "auto");
    const minimumDescriptionSize = quizLanding ? 16 : width <= 390 ? 17 : 20;
    assert.ok(descriptionStyle.size >= minimumDescriptionSize, "popup description uses a larger readable size");
    const popupSpacing = await description.evaluate(el =>
      el.getBoundingClientRect().top - el.previousElementSibling.getBoundingClientRect().bottom);
    assert.equal(popupSpacing, 16);
    if (!quizLanding) assert(await description.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const popup = el.parentElement.getBoundingClientRect();
      return [...range.getClientRects()].every(line => line.left >= popup.left + 16 && line.right <= popup.right - 16);
    }), "description wraps without crowding the sides of the popup");
    if (mobilityLanding) {
      const guide = dialog.getByRole("region", {name:"About the Mobility Scooter Guide", exact:true});
      assert.ok((await guide.boundingBox()).y >= page.viewportSize().height - 1, "the About section starts below the first screen");
      await guide.getByRole("heading", {name:"How to use the guide"}).scrollIntoViewIfNeeded();
      assert.ok(await page.evaluate(() => scrollY > 0), "the About section can be read by scrolling");
      await page.evaluate(() => scrollTo({top:0, behavior:"instant"}));
      const icon = card.locator("img");
      assert.equal(await icon.getAttribute("src"), "/images/mobility-scooter-landing-icon.webp");
      await icon.evaluate(el => el.decode());
      assert.equal((await icon.boundingBox()).height, 72);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the lander fits the viewport");
    } else if (quizLanding) {
      assert.equal(await card.locator("img").count(), 0, "the Nurse-style lander has no icon");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the lander fits the viewport");
      if (slug === "cat") {
        const firstAid = dialog.getByRole("region", {name: "First Aid for a Cat Bite"});
        assert.ok((await firstAid.boundingBox()).y >= page.viewportSize().height - 1, "first aid is below the landing screen");
        assert.equal(await firstAid.getByRole("link", {name: /^NHS:/}).getAttribute("href"), "https://www.nhs.uk/conditions/animal-and-human-bites/");
      }
    } else {
      assert.equal(await button.locator("svg").getAttribute("stroke-width"), "3");
      assert.ok(await button.evaluate(el => {
      const label = el.firstElementChild.getBoundingClientRect();
      const bounds = el.getBoundingClientRect();
      return Math.abs(label.left + label.width / 2 - bounds.left - bounds.width / 2) < 1
        && Math.abs(label.top + label.height / 2 - bounds.top - bounds.height / 2) < 1;
      }), "the label and arrow are centered as a group");
    }
    assert.equal(await hero.getAttribute("inert"), "");
    assert.equal(await dialog.evaluate(el => getComputedStyle(el).backdropFilter), quizLanding ? "none" : "blur(9px)");
    assert.equal(await hero.locator("h1").innerText(), gallery.landing.title);
    if (gallery.items[0].image) assert.equal(await image.getAttribute("src"), gallery.items[0].image.src);
    else assert.equal(await image.count(), 0);
    assert.equal(await hero.locator("button, p").count(), 0, "no CTA or ad note is rendered over the hero");
    assert.equal(await body.locator("section > p").count(), paragraphs.length);
    assert.equal(await body.locator("section img[loading=lazy]").count(), gallery.items.slice(1).filter(item => item.image).length);
    assert.equal(await body.locator("section > h2").nth(sectionCount - 1).textContent(), gallery.items.at(-1).title);
    assert.equal(await body.locator("section > p").first().textContent(), gallery.items[0].paragraphs[0]);
    await assertArticleLocked();
    const [noteBox, cardBox] = await Promise.all([note.boundingBox(), card.boundingBox()]);
    const buttonStyle = await button.evaluate(el => {
      const style = getComputedStyle(el);
      return {
        color: style.backgroundColor,
        gradient: style.backgroundImage,
        minHeight: style.minHeight,
        fontSize: style.fontSize,
        fullWidth: el.offsetWidth === el.parentElement.clientWidth,
        weight: style.fontWeight,
        animation: style.animationName,
        scales: el.getAnimations().flatMap(animation => animation.effect?.getKeyframes().map(frame => frame.transform) ?? []),
      };
    });
    if (quizLanding) assert.match(buttonStyle.gradient, /rgb\(226, 9, 54\)/);
    else assert.equal(buttonStyle.color, "rgb(205, 23, 52)");
    assert.equal(buttonStyle.minHeight, quizLanding ? "86px" : "76px");
    if (quizLanding) {
      assert.equal(buttonStyle.fontSize, "24.8px");
      assert.ok(buttonStyle.fullWidth, "the landing CTA spans the whole content column");
    }
    assert.equal(buttonStyle.weight, quizLanding ? "750" : "900");
    if (reducedMotion) assert.equal(buttonStyle.animation, "none");
    else {
      assert.match(buttonStyle.animation, quizLanding ? /startTestPulse/ : /popupActionPulse/);
      assert.ok(buttonStyle.scales.includes("scale(1.025)"), "the popup button pulses gently as a whole");
    }
    assert.ok(noteBox.y >= cardBox.y + cardBox.height && noteBox.y + noteBox.height >= 825 && noteBox.y + noteBox.height <= 845, "disclosure is visible at the bottom of the screen, outside the tappable card");
    assert.equal(await button.getAttribute("aria-describedby"), await note.getAttribute("id"));
    if (!quizLanding && width < 700 && gallery.items[0].image) assert.equal((await image.boundingBox()).width, width);
    const footer = page.locator(".site-footer");
    assert.equal(await footer.isVisible(), quizLanding);
    if (quizLanding) assert.ok((await footer.boundingBox()).y >= 843, "the visible footer starts below the landing viewport");
    await assertScrollLocked();
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots), [], "no preload");
    if (width <= 390) {
      await page.touchscreen.tap(2, 2);
      await note.tap();
    } else {
      await page.mouse.click(2, 2);
      await note.click();
    }
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots), [], "tapping outside the card cannot request an ad");
    assert.deepEqual(await quizStarts(), []);
    if (result === "completed" && width <= 390) await card.tap({position: {x: 20, y: 20}});
    else if (result === "completed") await card.click({position: {x: 20, y: 20}});
    else if (result === "dismissed") await button.press("Enter");
    else await button.click();
    await page.waitForFunction(() => window.nurseAds.slots.length === 1);
    assert.deepEqual(await page.evaluate(() => window.nurseAds.slots.map(({ path, format }) => [path, format])), [["/22677279144/rewarded", "REWARDED"]]);
    assert.deepEqual(await quizStarts(), [], "clicking or requesting does not count");
    if (result !== "no-fill") {
      const loading = dialog.getByRole("button", { name: /^loading/i });
      await loading.waitFor();
      assert.equal(await loading.isDisabled(), true);
      assert.equal(await loading.evaluate(el => getComputedStyle(el).backgroundColor), quizLanding ? "rgb(99, 103, 113)" : "rgb(98, 106, 115)", "the loading CTA is grey");
      assert.equal(await loading.evaluate(el => getComputedStyle(el).animationName), "none");
      if (width <= 390) await card.tap({position: {x: 20, y: 20}});
      else await card.click({position: {x: 20, y: 20}});
      assert.equal(await page.evaluate(() => window.nurseAds.slots.length), 1, "tapping the card while loading cannot request another ad");
      await page.evaluate(() => window.nurseReady());
    }
    if (result === "blocked" || result === "no-fill") {
      await page.getByRole("status").getByText("No ad is available right now. Please try again.").waitFor();
      assert.deepEqual(await quizStarts(), []);
      assert.deepEqual(startLogs, []);
      await assertScrollLocked();
      await assertArticleLocked();
    } else {
      await page.waitForFunction(() => window.nurseAds.shown === 1);
      const event = [["trackCustom", "QuizStart"]];
      assert.deepEqual(await quizStarts(), event, "Meta event fires as soon as the ad starts");
      await page.evaluate(() => window.nurseReady());
      assert.deepEqual(await quizStarts(), event, "duplicate ready event cannot send another event");
      assert.deepEqual(startLogs, ["[QuizStart] Rewarded ad started; Meta event queued."]);
      if (completeFirstAd) {
        await page.evaluate(() => window.nurseGrant());
        await assertArticleLocked();
        if (!quizLanding) assert.equal(await overflow(), "hidden", "a grant alone does not release the lock while the ad is open");
        if (multiAdEntry) assert.equal(await page.locator("[data-article-entry-progress]").count(), 0);
      }
      await page.evaluate(() => window.nurseClose());
      if (completeFirstAd) {
        if (multiAdEntry) {
          for (const [completed, label] of [[1, "Watch Ad"], [2, "Watch Final Ad"]]) {
            const step = page.locator(`[data-article-entry-progress="${completed}"]`);
            const reveal = step.getByRole("button", {name: label, exact: true});
            await reveal.waitFor();
            await assertArticleLocked();
            assert.equal(await page.evaluate(() => window.nurseAds.slots.length), completed, "ads are not preloaded");
            assert.equal(await step.getByRole("button").count(), 1, "the progress screen has no answer options");
            await reveal.click();
            await page.waitForFunction(count => window.nurseAds.slots.length === count, completed + 1);
            await page.evaluate(() => window.nurseReady());
            await page.waitForFunction(count => window.nurseAds.shown === count, completed + 1);
            if (result !== "second-dismissed") await page.evaluate(() => window.nurseGrant());
            await assertArticleLocked();
            assert.equal(await step.count(), 1, "the progress bar waits until close");
            await page.evaluate(() => window.nurseClose());
            if (result === "second-dismissed") {
              await reveal.waitFor();
              await assertArticleLocked();
              assert.equal(await page.evaluate(() => window.nurseAds.slots.length), 2, "dismissing the second ad does not automatically retry");
              assert.deepEqual(await quizStarts(), event);
              assert.deepEqual(errors, []);
              console.log(`${path} ${width}px: dismissed second ad does not advance the flow`);
              return;
            }
          }
        }
        await page.locator("[data-article-popup-card]").waitFor({ state: "detached" });
        assert.equal(await body.getAttribute("inert"), null);
        assert.deepEqual(await body.locator("section > p").allTextContents(), paragraphs);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.equal(await page.evaluate(() => scrollY), 0, "unlock leaves the page at the top, even with a deep link");
        assert.ok(await hero.getByRole("heading", {level: 1}).evaluate(el => {
          const bounds = el.getBoundingClientRect();
          return bounds.top >= 0 && bounds.bottom <= innerHeight;
        }), "the article title remains in view after unlocking");
        assert.notEqual(await overflow(), "hidden");
        assert.equal(await page.locator(".site-footer").isVisible(), true);
        const initialScroll = await page.evaluate(() => scrollY);
        await page.mouse.wheel(0, 400);
        await page.waitForFunction(initial => scrollY > initial + 150, initialScroll);
        if (width < 700 && gallery.items.slice(1).some(item => item.image)) assert.equal(await body.locator("img").first().evaluate(el => el.getBoundingClientRect().width), width);
        assert.equal(await body.locator("section a").count(), sourceCount);
        if (sourceCount) assert.deepEqual(await body.locator("section a").evaluateAll(links => links.map(link => link.getAttribute("href"))), gallery.gallery.sources.links.map(link => link.url));
        assert.equal(await page.locator("[data-rewarded-gallery] button").count(), 0, "no button remains after unlocking the article");
      } else {
        await button.waitFor();
        await assertScrollLocked();
        await assertArticleLocked();
        assert.equal(await dialog.isVisible(), true, "closing early keeps the landing");
      }
      assert.deepEqual(await quizStarts(), event, "only the first ad records QuizStart");
    }
    assert.equal(await page.evaluate(() => window.nurseAds.slots.length), multiAdEntry && result === "completed" ? 3 : 1, "only explicit ad actions request a slot");
    assert.equal(documents, 1);
    assert.equal(page.url(), url, "continued reading does not add pagination or change the URL");
    assert.deepEqual(errors, []);
    console.log(`${path} ${width}px: fbclid ${result} passed`);
  } finally {
    await context.close();
  }
}

try {
  for (const [width, result] of [[390, "direct"], [390, "completed"], [1280, "completed"], [390, "dismissed"], [1280, "no-fill"], [320, "blocked"]]) await run(width, result);
  if (multiAdEntry) await run(390, "second-dismissed");
  if (needsUtm) await run(390, "direct", "?fbclid=example");

  const firstPaint = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await firstPaint.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin !== base.origin || route.request().resourceType() === "script" ? route.abort() : route.continue();
  });
  const prerendered = await firstPaint.newPage();
  await prerendered.goto(new URL(path + (needsUtm ? "?fbclid&utm" : "?fbclid"), base).toString());
  const prerenderedEntry = prerendered.getByRole(entryRole, { name: gallery.landing.rewardedPopup.title, exact:true });
  await prerenderedEntry.waitFor();
  assert.equal(await prerendered.locator("html").getAttribute("data-nurse-popup"), "");
  assert.equal(await prerendered.locator("[data-rewarded-gallery]").getAttribute("data-popup-resolved"), null, "the dialog appears before React runs");
  assert.equal(await prerendered.locator("[data-gallery-body]").evaluate(el => getComputedStyle(el).display), quizLanding ? "none" : "block");
  assert.equal(await prerendered.locator("[data-gallery-hero] button").count(), 0, "there is no alternate CTA to flash");
  if (needsUtm) {
    await prerendered.goto(new URL(path + "?fbclid", base).toString());
    assert.equal(await prerenderedEntry.count(), 0, "fbclid alone does not open the popup on first paint");
    assert.equal(await prerendered.locator("html").getAttribute("data-nurse-popup"), null);
  }
  await prerendered.goto(new URL(path + "?utm_source=google&source=%3Ffbclid%3Dexample", base).toString());
  assert.equal(await prerenderedEntry.count(), 0, "only an actual fbclid key opens the popup");
  assert.equal(await prerendered.locator("[data-gallery-body]").isVisible(), true);
  await firstPaint.close();
  console.log(path + ": fbclid popup is visible with hydration disabled");

  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(new URL(path, base).toString());
  assert.equal(await page.locator("[data-gallery-body] section > p").count(), paragraphs.length, "all paragraphs are rendered in static HTML");
  assert.equal(await page.locator("[data-gallery-body]").isVisible(), true, "a direct visit can read the article even without JavaScript");
  assert.equal(await page.locator("[data-rewarded-gallery]").getByRole("button").count(), 0, "no CTA is visible on a direct visit");
  await page.locator("[data-gallery-body] h2").last().scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(() => scrollY) > 0, "a direct visitor can scroll to the end");
  const structuredData = await page.locator('script[type="application/ld+json"]').evaluateAll(scripts => scripts.map(script => JSON.parse(script.textContent)).find(item => item["@type"] === "Article"));
  assert.notEqual(structuredData.isAccessibleForFree, false, "the canonical article is freely available");
  await context.close();
  console.log(`${path}: direct visits can read all ${sectionCount} sections without an ad or JavaScript`);
} finally {
  await browser.close();
}
