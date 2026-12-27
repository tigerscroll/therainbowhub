// Run with npm run preview in a separate terminal. No live ad or tracking requests.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:" + (process.env.PORT || 4280);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ hasTouch: true });
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  await p.route("**/*", (route) =>
    new URL(route.request().url()).origin === base
      ? route.continue()
      : route.abort(),
  );
  const go = (key) => p.goto(base + key);
  await p.setViewportSize({ width: 360, height: 800 });
  for (const path of ["", "/it", "/pt", "/de", "/es", "/fr"]) {
    for (const loc of path ? ["/intelligence"] : [
      "",
      "/topics",
      "/guides",
      "/tools",
      "/intelligence",
      "/examples",
    ]) {
      await go(path + loc + "/".slice(0, Number(!loc && !path)));
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + loc,
      );
    }
  }
  await go("/guides");
  await p.fill("#filter", "interview");
  assert.equal(await p.locator(".entry:visible").count(), 1);
  await p.click(".entry:visible");
  await p.click(".bookmark");
  await go("/saved");
  assert.equal(await p.locator(".entry:visible").count(), 1);
  for (const tool of [
    "percentage",
    "unit-price",
    "study-planner",
    "reading-time",
    "map-distance",
    "weighted-mean",
    "timer",
    "flashcards",
  ]) {
    await go("/tools/" + tool);
    if (tool === "flashcards") {
      await p.fill("textarea", "hello | world");
      await p.click("form button");
      await p.click("output button:first-of-type");
      assert.match(await p.innerText("output"), /world/);
    } else if (tool === "timer") {
      await p.click("form button");
      await p.click("form button");
      assert.match(await p.innerText("output"), /15:00/);
    } else {
      assert.match(await p.innerText("output"), /[0-9]/);
      await p.fill("input", "");
      assert.match(await p.innerText("output"), /Enter valid/);
    }
  }
  console.log("Tools, bookmarks, search, mobile checked");
  const mockAds = () => {
    const listeners = {};
    window.metric = { starts: 0, destroyed: 0, meta: 0, google: 0 };
    window.adRequests = 0;
    window.inlineSlots = 0;
    window.anchorRequests = 0;
    window.activeAnchors = 0;
    window.fbq = (method, event) => {
      if (method === "trackCustom" && event === "QuizStart") metric.meta++;
    };
    window.gtag = () => metric.google++;
    const service = {
      isInitialLoadDisabled: () => location.search.includes("manual"),
      refresh(slots) { slots.forEach(slot => window.googletag.display(slot, true)); },
      addEventListener: (k, fn) => (listeners[k] ??= new Set()).add(fn),
      removeEventListener: (k, fn) => listeners[k].delete(fn),
    };
    window.googletag = {
      getConfig: () => ({}),
      pubadsReady: true,
      cmd: { push: (f) => f() },
      pubads: () => service,
      enums: { OutOfPageFormat: { REWARDED: 1, INTERSTITIAL: 2, BOTTOM_ANCHOR: 3 } },
      defineSlot() { window.inlineSlots++; throw Error("Unexpected display placement"); },
      defineOutOfPageSlot(path, format) {
        if (format === 3) window.anchorRequests++;
        if (path !== "/22677279144/rewarded" || format !== 1) throw Error("Unexpected ad placement");
        return { addService() {} };
      },
      destroySlots() {
        metric.destroyed++;
        return true;
      },
      display(slot, refreshed = false) {
        if (service.isInitialLoadDisabled() && !refreshed) return;
        window.adRequests++;
        const emit = (name, obj = {}) =>
          listeners[name]?.forEach((fn) => fn({ slot, ...obj }));
        if (window.noAd || location.search === "?no-fill") {
          emit("slotRenderEnded", { isEmpty: true });
          return;
        }
        const ready = () => emit("rewardedSlotReady", {
          makeRewardedVisible() {
            if (window.failStart) return false;
            metric.starts++;
            window.grant = () => emit("rewardedSlotGranted");
            window.closeAd = () => emit("rewardedSlotClosed");
            return true;
          },
        });
        if (location.search.includes("delayed")) window.releaseAd = ready;
        else ready();
      },
    };
  };
  await p.setViewportSize({ width: 375, height: 780 });
  await p.addInitScript(mockAds);
  const checkCard = async (selector) => {
    const card = p.locator(selector);
    const before = await p.evaluate(() => adRequests);
    await card.tap({ position: { x: 12, y: 18 } });
    for (const item of await card.locator("h1, h2, p:visible, progress:visible").all()) {
      await item.tap();
    }
    assert.equal(await p.evaluate(() => adRequests), before, selector);
    assert(!(await p.isVisible("dialog")));
  };
  for (const path of ["/article?utm=test", "/beaches?flow=2", "/fishing", "/de/nasa"]) {
    assert.equal((await go(path)).status(), 404);
    assert.equal(await p.locator("#exam, #beach-gate").count(), 0);
  }
  const quiz = "intelligence";
  for (const l of ["/pt", "/fr", "/de", "/es", "/it"]) {
    await go(l + "/" + quiz + "?utm_source=test&delayed");
    await p.waitForLoadState("networkidle");
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [0, 0, 0]);
    assert(!(await p.isVisible("header")));
    const tap = async (sel, n) => {
      await p.click(sel);
      await p.waitForFunction((n) => adRequests === n, n);
      assert(await p.isVisible("dialog[open]"));
      await p.evaluate(() => releaseAd());
      await p.waitForFunction((n) => metric.starts === n, n);
    };
    const finish = () =>
      p.evaluate(() => {
        grant();
        closeAd();
      });
    await checkCard("#exam .cover");
    const initial = await p.textContent(".start");
    await tap(".start", 1);
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.meta]), [1, 1]);
    await p.evaluate(() => closeAd());
    assert(await p.isVisible(".landing"));
    assert(await p.isEnabled(".start"));
    assert.equal(await p.textContent(".start"), initial);
    await tap(".start", 2);
    await finish();
    for (let i = 0; i < 10; i++) {
      await p.waitForSelector("[data-choice]:not([disabled])");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        l + " " + i,
      );
      assert.deepEqual(await p.evaluate(() => [anchorRequests, activeAnchors, inlineSlots]), [0, 0, 0]);
      assert(await p.evaluate(() => {
        const answers = [...document.querySelectorAll(".choices button")];
        const bottomGap = innerHeight - answers.at(-1).getBoundingClientRect().bottom;
        if (innerWidth <= 600 && (bottomGap < 5 || bottomGap > 40)) return false;
        return answers.length === 4 && answers.every(el => {
          const rect = el.getBoundingClientRect();
          return rect.height >= 64 && rect.height <= 78 && rect.top >= 0 && rect.bottom <= innerHeight;
        });
      }), `Intelligence ${l || "en"} question ${i + 1} should fit without scrolling`);
      await p.click('[data-choice="0"]');
    }
    assert.equal(await p.evaluate(() => adRequests), 2); // One cancelled, one completed.
    await p.waitForSelector("[data-action=grade]");
    await checkCard("#exam .ready");
    await tap("[data-action=grade]", 3);
    await p.evaluate(() => grant());
    assert(!(await p.isVisible(".halfway")));
    assert(!(await p.isVisible(".result")));
    await p.evaluate(() => closeAd());
    await p.waitForSelector(".result");
    assert.equal(await p.locator(".key section .wrong").count(), 8);
    assert.equal(await p.locator(".key section .right").count(), 8);
    assert.equal(await p.locator(".key button, .halfway").count(), 0);
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [3, 3, 1]);
    await p.click("[data-action=restart]");
    await p.waitForSelector(".landing");
    console.log(quiz, l || "en", "passed");
  }
  await go("/intelligence?no-fill");
  await p.click(".start");
  await p.waitForSelector(".choices");
  assert.equal(await p.evaluate(() => metric.meta), 0);
  console.log("no fill OK");
  await p.setViewportSize({ width: 375, height: 667 });
  await go("/intelligence?utm_source=test&manual&delayed");
  assert.equal(await p.innerText(".cover .subtitle"), "QUICK QUESTIONS · INSTANT FEEDBACK");
  const coverBox = await p.locator(".cover").boundingBox();
  const { questions: bank, stages } = await p.evaluate(() =>
    JSON.parse(document.querySelector("#quiz-copy").textContent));
  let shown = 0;
  p.on("console", msg => { if (msg.text().startsWith("[RewardedAd] Ad started; Google Ads conversion queued.")) shown++; });
  const finishAd = () => p.evaluate(() => { grant(); closeAd(); });
  const startQuickAd = async selector => {
    await p.click(selector);
    await p.waitForFunction(() => !!window.releaseAd);
    assert.equal(await p.innerText("dialog[open] h2"), "Quick ad first..\n(Close it top right)");
    assert.equal(await p.locator("dialog[open] .ad-close-hint").evaluate(el => getComputedStyle(el).fontWeight), "700");
    await p.evaluate(() => { releaseAd(); delete window.releaseAd; });
    await p.waitForFunction(() => metric.starts > metric.destroyed);
    assert(!(await p.isVisible("dialog[open]")));
  };
  assert.equal(await p.evaluate(() => adRequests), 0);
  await startQuickAd(".start");
  await finishAd();
  for (let i = 0; i < bank.length; i++) {
    await p.waitForSelector("[data-choice]:enabled");
    const [prompt, , index] = bank[i];
    const stage = Math.floor(i / 10);
    assert.equal(await p.textContent(".prompt h1"), prompt);
    assert.equal(await p.textContent(".tag"), stages[stage] + " · Question " + (i % 10 + 1) + " of 10");
    assert.deepEqual(await p.evaluate(() => [anchorRequests, inlineSlots]), [0, 0]);
    assert(await p.evaluate(() => {
      const buttons = [...document.querySelectorAll(".choices button")];
      return buttons.length === 4 && buttons.every(b => b.offsetHeight >= 64)
        && document.documentElement.scrollWidth <= innerWidth;
    }), "Check answer layout on question " + (i + 1));
    await p.click('[data-choice="' + (index + Number(i % 5 === 0)) % 4 + '"]');
    if ((i + 1) % 10) continue;
    await p.waitForSelector(".stage-loader");
    assert.equal(await p.isVisible(".stage-score"), false);
    assert.equal(await p.isVisible('[data-action="continue"]'), false);
    const loadingBox = await p.locator(".stage-card").boundingBox();
    assert.equal(loadingBox.x, coverBox.x);
    assert.equal(loadingBox.width, coverBox.width);
    assert(Math.abs(loadingBox.y + loadingBox.height / 2 - coverBox.y - coverBox.height / 2) < 1);
    await p.waitForSelector(".stage-score");
    assert.deepEqual(await p.locator(".stage-card").boundingBox(), loadingBox);
    if (!stage) {
      await p.reload();
      await p.waitForSelector(".stage-card");
      assert.equal(await p.locator(".stage-loader").count(), 0);
    }
    assert.equal(await p.locator(".answer-map, .recap, [data-peek], .key").count(), 0);
    assert.equal(await p.textContent(".stage-score"), "8 / 10");
    assert.equal(await p.textContent(".up-next"), stage < 9 ? "Up next: " + stages[stage + 1] : "Your results are ready");
    const nextStage = () => startQuickAd('[data-action="continue"]');
    if (!stage) {
      await nextStage();
      await p.evaluate(() => closeAd());
      assert(await p.isVisible(".stage-card"));
    }
    await nextStage();
    await p.evaluate(() => grant());
    assert(await p.isVisible(".stage-card"));
    await p.evaluate(() => closeAd());
    if (!stage) {
      await p.waitForSelector(".choices");
      await p.reload();
    }
  }
  await p.waitForSelector(".result");
  assert.match(await p.innerText(".result"), /80\/100/);
  assert.equal(await p.locator(".key section").count(), 20);
  assert.equal(shown, 12); // 11 unlocks and one intentionally cancelled attempt.
  assert.deepEqual(await p.locator(".scores b").allTextContents(), Array(5).fill("16/20"));
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.meta, anchorRequests, inlineSlots]), [9,0,0,0]);
  await p.click("[data-action=restart]");
  await p.reload();
  await p.waitForSelector(".landing");
  console.log("Intelligence: ten checkpoints, answer review, retries, resume and restart passed");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
