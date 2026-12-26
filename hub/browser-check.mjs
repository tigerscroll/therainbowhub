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
    for (const loc of [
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
    window.displayRequests = [];
    window.anchorRequests = 0;
    window.activeAnchors = 0;
    window.ayManagerEnv = { geoInfo: location.search.includes("ukcmp")
      ? { isEEAOrUK: true, country: "GB" } : { isEEAOrUK: false, country: "AU" } };
    window.pbjs = { existing: true };
    window.auctions = [];
    const slots = [];
    function mockSlot(code, spec) {
      const targeting = {};
      const slot = { ...spec, addService() {}, getSlotElementId: () => code,
        getAdUnitPath: () => "/22677279144/display",
        getConfig: () => ({ targeting }),
        setConfig(config) { Object.assign(targeting, config.targeting); },
      };
      slots.push(slot);
      return slot;
    }
    window.fbq = (method, event) => {
      if (method === "trackCustom" && event === "QuizStart") metric.meta++;
    };
    window.gtag = () => metric.google++;
    const service = {
      getSlots: () => slots,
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
      defineSlot(path, sizes, id) {
        const quiz = location.pathname === "/intelligence";
        const expected = quiz ? (innerWidth >= 336 ? [[336,280]] : [[300,250]])
          : [[336,280],[300,250],[300,600]].filter(([w]) => w <= document.querySelector(".question").clientWidth);
        if (path !== "/22677279144/display" || id !== (quiz ? "intelligence-inline" : "fish-next") || JSON.stringify(sizes) !== JSON.stringify(expected))
          throw Error("Unexpected display placement");
        window.inlineSlots++;
        return mockSlot(id, { id, sizes });
      },
      defineOutOfPageSlot(path, format) {
        if (path === "/22677279144/display" && format === 3) {
          if (innerWidth === 1280) return null;
          window.activeAnchors++;
          return mockSlot("google-anchor", { anchor: true });
        }
        const expected = location.pathname.endsWith("/fishing") ? "/22677279144/display" : "/22677279144/rewarded";
        if (path !== expected || format !== 1) throw Error("Unexpected ad placement");
        return { addService() {} };
      },
      destroySlots(slots) {
        if (slots?.[0]?.id || slots?.[0]?.anchor) {
          window.inlineSlots -= slots.filter(s => s.id).length;
          window.activeAnchors -= slots.filter(s => s.anchor).length;
          return true;
        }
        metric.destroyed++;
        return true;
      },
      display(slot, refreshed = false) {
        if (service.isInitialLoadDisabled() && !refreshed) return;
        if (slot.anchor || slot.id) auctions.push({ id: slot.getSlotElementId(), ...slot.getConfig().targeting });
        if (slot.anchor) {
          window.anchorRequests++;
          return;
        }
        if (slot.id) {
          displayRequests.push(slot.id);
          const box = document.getElementById(slot.id);
          const [width, height] = displayRequests.length % 2 ? slot.sizes[0] : slot.sizes.at(-1);
          const ad = document.createElement("div");
          ad.style.cssText = `width:${width}px;height:${height}px;background:#ccc`;
          box.replaceChildren(ad);
          listeners.slotRenderEnded.forEach(fn => fn({ slot, isEmpty: window.emptyDisplay, size:[width, height] }));
          return;
        }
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
  const checkGuideCard = async () => {
    const card = p.locator("#beach-gate .cover:visible");
    await p.mouse.click(5, 5);
    assert.equal(await p.evaluate(() => adRequests), 0);
    assert.equal(await card.evaluate(el => getComputedStyle(el).cursor), "pointer");
    for (const item of [card, ...await card.locator("h2, p:visible").all()]) {
      const before = await p.evaluate(() => adRequests);
      await item.tap(item === card ? { position: { x: 12, y: 18 } } : {});
      await p.waitForFunction(n => adRequests === n + 1, before);
      await card.evaluate(el => el.click());
      assert.equal(await p.evaluate(() => adRequests), before + 1);
      await p.evaluate(() => closeAd());
      await p.waitForSelector("#beach-gate .cover:visible button:enabled");
      assert(!(await p.isVisible("#beach-guide")));
    }
  };
  const checkReading = async () => {
    const url = new URL(p.url());
    assert.equal(await p.evaluate(() => inlineSlots), 0);
    assert.equal(await p.locator("#guide-display").count(), 0);
    const link = p.locator(".guide-continue");
    const hasUTM = /utm/i.test(url.search);
    assert.equal(await p.isVisible("header"), !hasUTM);
    assert.equal(await link.count(), hasUTM ? 1 : 0);
    const gallery = hasUTM && !["/mobilityscooter", "/hearingaids", "/dentalimplants", "/courses"].includes(url.pathname);
    assert.equal(await p.isVisible("#guide-rest"), gallery || !hasUTM);
    assert.equal(await p.isVisible("#beach-guide .lead"), true);
    if (!hasUTM) return;
    if (gallery) {
      assert.equal(await link.innerText(), "Next Slide");
      assert.match(await p.innerText(".slide-bar span"), /slide 1 of \d+/i);
      assert.equal(await p.locator("#guide-rest > h2:visible").count(), 0);
      const checkButton = async () => {
        const [color, background] = await link.evaluate(el => {
          const style = getComputedStyle(el);
          return [style.color, style.backgroundColor];
        });
        assert.equal(color, "rgb(255, 255, 255)");
        assert.notEqual(color, background);
      };
      await link.hover();
      await checkButton();
      await link.tap();
      await p.waitForSelector(".slide-controls [rel=prev]:visible");
      assert.equal(new URL(p.url()).searchParams.get("slide"), "2");
      assert(!(await p.isVisible("#beach-guide .lead")));
      await link.hover();
      await checkButton();
      assert.equal(await p.evaluate(() => inlineSlots), 0);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.click(".slide-controls [rel=prev]");
      await p.waitForSelector("#beach-guide .lead");
      return;
    }
    assert.equal(await link.innerText(), "Continue Reading");
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await link.evaluate(el => el.scrollIntoView({block: "center", behavior: "instant"}));
    await link.evaluate(el => el.addEventListener("click", () => {
      window.beforeContinue = [scrollY, adRequests, metric.meta];
    }, { once: true }));
    await link.click();
    await p.waitForURL(base + url.pathname);
    await p.waitForSelector("#guide-rest");
    assert.equal(await link.count(), 0);
    assert.deepEqual(await p.evaluate(() => [scrollY, adRequests, metric.meta]), await p.evaluate(() => window.beforeContinue));
    assert.equal(await p.evaluate(() => inlineSlots), 0);
  };
  for (const query of ["", "?fbclid=only", "?ref=direct", "?flow=20"]) {
    await go("/beaches" + query);
    await checkReading();
    assert(await p.isVisible("#beach-guide h1"));
    assert(await p.isVisible("header"));
    assert(!(await p.isVisible("#beach-gate")));
    assert.equal(await p.evaluate(() => adRequests), 0);
  }
  const beachesNote = "One short ad first, then start.";
  for (const [query, answer] of [["?flow=2", "Yes"], ["?utm_source=test&flow=2", "No"]]) {
    await go("/beaches" + query);
    await p.waitForLoadState("networkidle");
    assert.equal(await p.innerText("#beach-prompt"), "Do You Know What Really Happens At Adults-Only Beaches?");
    assert.equal(await p.innerText("#poll-note"), beachesNote);
    assert(!(await p.isVisible("#beach-unlock")));
    assert(!(await p.isVisible("#beach-guide")));
    const choice = p.getByRole("button", { name: answer, exact: true });
    await p.mouse.click(5, 5);
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta, metric.google]), [0, 0, 0, 0]);
    await choice.click();
    await p.evaluate(() => document.querySelectorAll(".beach-options button").forEach(b => b.click()));
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [1, 1, 1]);
    assert(!(await p.isVisible("#beach-unlock")));
    await p.evaluate(() => closeAd());
    await p.waitForSelector("#beach-question [role=status]:not(:empty)");
    assert(await p.isVisible("#beach-question"));
    await p.evaluate(() => window.noAd = true);
    await choice.click();
    await p.waitForFunction(() => document.querySelector("#beach-question [role=status]").textContent.includes("No ad"));
    assert(!(await p.isVisible("#beach-unlock")));
    await p.evaluate(() => window.noAd = false);
    await choice.click();
    await p.evaluate(() => grant());
    assert(!(await p.isVisible("#beach-unlock")));
    await p.evaluate(() => closeAd());
    await p.waitForSelector("#beach-guide");
    assert.equal(await p.locator("#beach-gate").count(), 0);
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [3, 2, 2]);
    await checkReading();
    await p.evaluate(() => sessionStorage.removeItem("hub:beaches:v1"));
  }
  await go("/beaches?utm_source=test");
  await p.waitForLoadState("networkidle");
  assert(!(await p.isVisible("#beach-question")));
  assert(!(await p.isVisible("header")));
  assert(!(await p.isVisible("#beach-guide")));
  await p.mouse.click(10, 10);
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta, metric.google]), [0, 0, 0, 0]);
  assert.equal(await p.innerText(".start"), "SEE NOW");
  assert.equal(await p.locator("#beach-gate progress").count(), 0);
  assert(!(await p.isVisible("#count")));
  assert.equal(await p.innerText("#note"), beachesNote);
  const tapButton = async (sel, twice = false) => {
    const box = await p.locator(sel).boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await p.mouse.click(x, y, { clickCount: twice ? 2 : 1 });
  };
  const watch = async (sel) => {
    await p.evaluate(() => window.grant = undefined);
    await tapButton(sel, true);
    await p.waitForFunction(() => typeof window.grant === "function");
    assert(await p.evaluate(() => metric.meta === metric.starts && metric.starts > 0));
  };
  await watch(".start");
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [1, 1, 1]);
  await p.evaluate(() => closeAd());
  await p.waitForSelector("[role=status]:not(:empty)");
  await p.evaluate(() => window.noAd = true);
  await tapButton(".start");
  await p.waitForFunction(() => document.querySelector("#beach-unlock [role=status]").textContent.includes("No ad"));
  await p.evaluate(() => window.noAd = false);
  await p.evaluate(() => window.failStart = true);
  await tapButton(".start");
  await p.waitForFunction(() => adRequests === 3 && !document.querySelector(".start").disabled);
  assert.deepEqual(await p.evaluate(() => [metric.starts, metric.meta]), [1, 1]);
  await p.evaluate(() => window.failStart = false);
  // Advance only the full-screen watchdog, without receiving a close event.
  await p.evaluate(() => {
    const schedule = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => {
      if (ms !== 180000) return schedule(fn, ms, ...args);
      window.timeoutAd = fn;
      window.setTimeout = schedule;
      return 0;
    };
  });
  await watch(".start");
  await p.evaluate(() => { grant(); timeoutAd(); });
  await p.waitForSelector(".start:enabled");
  assert(!(await p.isVisible("#beach-guide")));
  const unlockOnce = async (selector) => {
    const before = await p.evaluate(() => adRequests);
    await watch(selector);
    await p.evaluate(() => grant());
    assert(!(await p.isVisible("#beach-guide")));
    assert.equal(await p.evaluate(() => inlineSlots), 0);
    await p.evaluate(() => closeAd());
    await p.waitForSelector("#beach-guide");
    assert.equal(await p.locator("#beach-gate").count(), 0);
    assert.equal(await p.evaluate(() => adRequests), before + 1);
    await checkReading();
  };
  await unlockOnce("#beach-unlock h2");
  assert.equal(await p.evaluate(() => sessionStorage.getItem("hub:beaches:v1")), "1");
  await p.reload();
  await p.waitForSelector("#beach-guide");
  assert.equal(await p.evaluate(() => adRequests), 0);
  assert.equal(await p.locator("#guide-rest a").count(), 10);
  assert(!(await p.isVisible(".start")));
  await p.evaluate(() => sessionStorage.removeItem("hub:beaches:v1"));
  await go("/beaches?utm=delayed");
  assert.equal(await p.evaluate(() => adRequests), 0);
  await tapButton(".start", true);
  await p.waitForFunction(() => typeof window.releaseAd === "function");
  await p.waitForSelector("dialog[open]");
  assert.equal(await p.innerText("dialog[open] #loading"), "Loading...");
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [1, 0, 0]);
  await p.evaluate(() => releaseAd());
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [1, 1, 1]);
  await p.evaluate(() => closeAd());
  for (const [width, query] of [[320, "manual"], [390, "mobile"]]) {
    await p.setViewportSize({ width, height: 780 });
    await p.evaluate(() => sessionStorage.removeItem("hub:beaches:v1"));
    await go("/beaches?utm=" + query);
    assert.equal(await p.evaluate(() => adRequests), 0);
    await unlockOnce(".start");
  }
  await p.setViewportSize({ width: 375, height: 780 });
  for (const query of ["?UTM=unsupported", "?utm=manual"]) {
    await go("/beaches" + query);
    await p.waitForSelector(".guide-continue");
    assert.equal(await p.evaluate(() => adRequests), 0);
    await checkReading();
  }
  await p.reload();
  await p.waitForSelector("#beach-guide");
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await p.evaluate(() => adRequests), 0);
  for (const saved of ["5", "2"]) {
    await p.evaluate(n => sessionStorage.setItem("hub:beaches:v1", n), saved);
    await go("/beaches?flow=2");
    await p.waitForSelector("#beach-guide");
    assert.equal(await p.evaluate(() => adRequests), 0);
  }
  console.log("Beaches: single ad, no fill, cancellation, double click, reload and legacy unlock passed");
  for (const subject of ["Events", "Hotels", "Streaming"]) {
    const key = subject.toLowerCase();
    await go("/" + key);
    const article = p.locator("#beach-guide");
    assert.equal(await article.locator("h1").innerText(), `Adults-Only ${subject}`);
    assert.equal(await article.locator("a").count(), 10);
    assert.equal(await p.evaluate(() => adRequests), 0);
    const articleText = await article.innerText();
    for (const [query, first] of [["?utm", ".start"], ["?flow=2", ".beach-options button:first-child"], ["?utm_source=test&flow=2", ".beach-options button:last-child"]]) {
      await go("/" + key + query);
      await p.waitForLoadState("networkidle");
      assert(!(await article.isVisible()));
      assert.equal(await p.evaluate(() => adRequests), 0);
      if (first === ".start") assert.equal(await p.innerText(first), "SEE NOW");
      else {
        assert.equal(await p.innerText("#beach-prompt"), key === "streaming" ? "Have You Seen These Adults-Only Shows?" : `Do You Know What Really Happens At Adults-Only ${subject}?`);
        assert.deepEqual(await p.locator(".beach-options button").allTextContents(), ["Yes", "No"]);
      }
      await checkGuideCard();
      await unlockOnce(first);
      if (query.includes("utm")) {
        assert.equal(await article.evaluate(el => {
          const copy = el.cloneNode(true);
          copy.querySelectorAll(".slide-bar, .slide-controls").forEach(n => n.remove());
          return copy.textContent.replace(/\s/g, "");
        }), articleText.replace(/\s/g, ""));
      } else assert.equal(await article.innerText(), articleText);
      assert(await article.isVisible());
      assert.equal(await p.evaluate(() => sessionStorage.getItem("hub:beaches:v1")), "2");
      await p.evaluate(k => sessionStorage.removeItem(`hub:${k}:v1`), key);
    }
    console.log(subject, "direct, SEE NOW, Yes and No paths and independent progress passed");
  }
  for (const [path, headline, title, cta = "SEE NOW", colour = "rgb(40, 93, 221)"] of [
    ["/mobilityscooter", "Free Mobility Scooter", "How to Get a Free Mobility Scooter"],
    ["/hearingaids", "Free Hearing Aids", "How to Get Free Hearing Aids"],
    ["/dentalimplants", "Free Dental Implants", "How to Get Free Dental Implants"],
    ["/courses", "Fully Funded Courses", "Fully Funded Courses"],
    ["/perfectly", "Perfectly Timed Photos", "Perfectly Timed Photos", "SEE NOW", "rgb(197, 20, 54)"],
  ]) {
    for (const suffix of ["", "?flow=2"]) {
      await go(path + suffix);
      assert(await p.isVisible("#beach-guide"));
      assert.equal(await p.innerText("#beach-guide h1"), title);
      assert.equal(await p.locator("#beach-question").count(), 0);
      assert.equal(await p.evaluate(() => adRequests), 0);
    }
    await go(path + "?utm_source=test&flow=2");
    await p.waitForLoadState("networkidle");
    assert.equal(await p.innerText("#beach-unlock h2"), headline);
    assert.equal(await p.innerText(".start"), cta);
    assert.equal(await p.locator(".start").evaluate(el => getComputedStyle(el).backgroundColor), colour);
    await checkGuideCard();
    await unlockOnce(".start");
    await go(path + "?utm");
    await p.waitForSelector("#beach-guide");
    assert.equal(await p.evaluate(() => adRequests), 0);
    await checkReading();
    if (path === "/perfectly") {
      const images = p.locator(".photo-story figure img");
      assert.equal(await images.count(), 50);
      for (const image of await images.all()) {
        if (!(await image.isVisible())) await p.click(".slide-controls [rel=next]");
        await image.scrollIntoViewIfNeeded();
        assert(await image.evaluate(async el => {
          await el.decode();
          return el.width <= innerWidth &&
            Math.abs(el.width * el.naturalHeight / el.naturalWidth - el.height) < 4;
        }));
      }
    }
    assert.equal(await p.evaluate(key => sessionStorage.getItem(key), "hub:" + path.slice(1) + ":v1"), "1");
    console.log(headline, "direct, no poll, CTA colour, single ad and reload passed");
  }
  await p.evaluate(() => sessionStorage.clear());
  const picker = base + "/article";
  const campaign = "?utm_source=example&utm_campaign=summer&fbclid=abc%2B123&gclid=demo&subid=one&subid=two&empty=&flow_id=9";
  await go("/article" + campaign + "&flow=2&slide=4&FLOW=1&Slide=1");
  assert.equal(await p.innerText("#beach-unlock h2"), "Content Is Ready");
  assert.equal(await p.locator("body").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(255, 255, 255)");
  assert.equal(await p.locator("#beach-unlock h2").evaluate(el => getComputedStyle(el).color), "rgb(0, 0, 0)");
  assert.equal(await p.innerText("#note"), "3 quick ads, then continue.");
  const checkOpening = async n => {
    assert.equal(await p.innerText("#beach-unlock h2"), n === 1 ? "2 Ads to Go" : "1 Ad to Go");
    assert.equal(await p.innerText(".unlock-label strong"), n + " of 3 ads complete");
    assert.equal(await p.innerText(".unlock-label span"), n === 1 ? "33%" : "67%");
    assert.equal(await p.locator(".start").textContent(), n === 1 ? "Watch Next Ad" : "Watch Final Ad");
    assert.equal(await p.locator(".unlock-meter i").count(), 3);
    assert.equal(await p.locator(".unlock-meter .complete").count(), n);
    assert.equal(await p.locator(".unlock-meter").count(), 1);
    assert.equal(await p.getAttribute(".unlock-meter", "aria-valuenow"), String(n));
    assert.equal(await p.getAttribute(".unlock-meter", "aria-valuemax"), "3");
    assert.equal(await p.innerText("#note"), "Then choose the content you want to see.");
    assert(await p.evaluate(() => {
      const bounds = document.querySelector("#beach-unlock").getBoundingClientRect();
      return bounds.top >= 0 && bounds.bottom <= innerHeight;
    }));
    assert(!(await p.isVisible(".article-directory")));
  };
  assert.equal(await p.locator("#note").evaluate(el => innerHeight - el.getBoundingClientRect().bottom), 18);
  assert.equal(await p.locator(".start svg").count(), 1);
  assert.match(await p.locator(".start").evaluate(el => getComputedStyle(el).backgroundImage), /rgb\(237, 18, 59\)/);
  assert(!(await p.isVisible(".article-directory")));
  await watch(".start");
  await p.evaluate(() => grant());
  assert.equal(new URL(p.url()).origin, base);
  assert(!(await p.isVisible(".unlock-label")));
  assert.deepEqual(await p.evaluate(() => [adRequests, inlineSlots, metric.meta]), [1, 0, 1]);
  await p.evaluate(() => window.scrollTo(0, 300));
  await p.evaluate(() => closeAd());
  await p.waitForURL(picker + campaign);
  await p.waitForSelector(".start:enabled");
  await checkOpening(1);
  assert(!(await p.isVisible(".article-directory")));
  assert.equal(await p.evaluate(() => adRequests), 1);
  await p.evaluate(() => history.replaceState(history.state, "", location.href + "&flow=2&slide=4"));
  await p.reload();
  await p.waitForSelector(".unlock-label");
  await p.waitForSelector(".start:enabled");
  await watch(".start");
  await p.evaluate(() => { history.replaceState(null, ""); closeAd(); });
  await p.waitForSelector("#beach-gate [role=status]:not(:empty)");
  assert(!(await p.isVisible(".article-directory")));
  await checkOpening(1);
  assert.equal(await p.evaluate(() => history.state?.directoryAds), 1);
  await watch(".start");
  await p.evaluate(() => grant());
  await checkOpening(1);
  await p.evaluate(() => closeAd());
  await checkOpening(2);
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.meta]), [2, 2]);
  await p.reload();
  await p.waitForSelector(".unlock-label");
  await checkOpening(2);
  await watch(".start");
  await p.evaluate(() => grant());
  await checkOpening(2);
  await p.evaluate(() => closeAd());
  await p.waitForSelector(".article-directory");
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.meta, history.state.directoryAds]), [1, 1, 3]);
  await p.reload();
  const choice = 'button[data-item="events"]';
  await p.waitForSelector(choice + ":enabled");
  assert.equal(await p.locator(".portal-grid button").count(), 5);
  assert.equal(await p.evaluate(() => adRequests), 0);
  assert.equal(await p.locator(".unlock-meter, .start").count(), 0);
  assert(await p.isVisible("#pick-note"));
  await watch(choice);
  await p.evaluate(() => closeAd());
  await p.waitForSelector(".pick-bottom [role=status]:not(:empty)");
  assert.equal(p.url(), picker + campaign);
  await watch(choice);
  await p.evaluate(() => grant());
  assert.equal(p.url(), picker + campaign);
  assert.deepEqual(await p.evaluate(() => [adRequests, inlineSlots, metric.meta]), [2, 0, 2]);
  await p.evaluate(() => closeAd());
  await p.waitForURL(base + "/events" + campaign);
  await p.waitForSelector(".slide-controls");
  assert.equal(await p.evaluate(() => adRequests), 0);
  await p.click(".slide-bar a");
  await p.waitForURL(picker + campaign);
  const cards = p.locator(".portal-grid button");
  for (const key of ["events", "events", "beaches", "hotels", "streaming", "perfectly"]) {
    const card = p.locator('button[data-item="' + key + '"]');
    await card.waitFor();
    assert.equal(await cards.count(), 5);
    assert.equal(await p.evaluate(() => adRequests), 0);
    await card.click();
    await p.waitForFunction(() => typeof grant === "function");
    assert.equal(await p.evaluate(() => adRequests), 1);
    await p.evaluate(() => { grant(); closeAd(); });
    await p.waitForURL(base + "/" + key + campaign);
    await p.waitForSelector(".slide-controls");
    assert.equal(await p.evaluate(() => adRequests), 0);
    assert(!(await p.isVisible("header")));
    await p.click(".slide-controls [rel=next]");
    await p.waitForSelector(".slide-controls [rel=prev]:visible");
    await p.goBack();
    await p.waitForSelector("#beach-guide .lead");
    await p.goForward();
    await p.waitForSelector(".slide-controls [rel=prev]:visible");
    await p.reload();
    await p.waitForSelector(".slide-controls [rel=prev]:visible");
    assert.match(await p.innerText(".slide-bar span"), /slide 2 of /i);
    // Jump to the final slide in the same history entry.
    await p.evaluate(() => {
      const url = new URL(location.href);
      url.searchParams.set("slide", document.querySelector(".slide-bar span").textContent.split(" ").at(-1));
      history.replaceState(history.state, "", url);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await p.waitForSelector(".portal-return");
    await p.click(".portal-return");
    await p.waitForURL(picker + campaign);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await go("/courses?utm");
  assert(await p.isVisible("#beach-gate"));
  await go("/article");
  await p.waitForSelector("#beach-gate");
  await p.evaluate(() => sessionStorage.setItem("hub:article:v1", "2"));
  await p.reload();
  await p.waitForSelector("#beach-gate");
  assert.equal(p.url(), base + "/article");
  assert.equal(await p.evaluate(() => adRequests), 0);
  await watch(".start");
  await p.evaluate(() => { grant(); closeAd(); });
  await checkOpening(1);
  await watch(".start");
  await p.evaluate(() => { grant(); closeAd(); });
  await checkOpening(2);
  await watch(".start");
  // The ad can replace the current history entry between grant and close.
  await p.evaluate(() => { grant(); history.replaceState(null, ""); });
  await checkOpening(2);
  assert(!(await p.isVisible(".article-directory")));
  await p.evaluate(() => closeAd());
  assert.equal(await p.locator(".unlock-meter, .unlock-label").count(), 0);
  assert(await p.isVisible(".article-directory"));
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.meta]), [3, 3]);
  await p.click("button[data-item=beaches]");
  await p.waitForFunction(() => typeof grant === "function");
  await p.evaluate(() => { grant(); closeAd(); });
  await p.waitForURL(base + "/beaches");
  await p.waitForSelector(".portal-return");
  assert.equal(await p.locator(".slide-controls").count(), 0);
  await p.click(".portal-return");
  await p.waitForURL(picker);
  assert.equal(await p.evaluate(() => adRequests), 0);
  await p.evaluate(() => sessionStorage.clear());
  await go("/beaches?utm=manual");
  await watch(".start");
  await p.evaluate(() => { grant(); closeAd(); });
  await p.click(".slide-bar a");
  await p.waitForURL(base + "/article?utm=manual");
  await p.waitForSelector("#beach-gate");
  assert(!(await p.isVisible(".article-directory")));
  assert(!(await p.isVisible(".unlock-meter")));
  console.log("Article collection: all five cards, repeat selections, campaign fields, cancellation, reload and fresh entry passed");
  for (const quiz of ["intelligence", "nasa"]) for (const l of ["", "/pt", "/fr", "/de", "/es", "/it"]) {
    if (quiz === "intelligence" && !l) continue;
    await go(l + "/" + quiz + "?utm_source=test&delayed");
    await p.waitForLoadState("networkidle");
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [0, 0, 0]);
    assert(!(await p.isVisible("header")));
    const tap = async (sel, n) => {
      await p.click(sel);
      await p.waitForFunction((n) => adRequests === n, n);
      if (quiz === "nasa") {
        assert.equal(await p.locator("dialog").count(), 0);
        const button = p.locator(sel);
        assert(await button.isDisabled());
        assert.equal(await button.textContent(), await p.evaluate(() =>
          JSON.parse(document.getElementById("quiz-copy").textContent).labels["Loading.."]));
        assert.equal(await button.evaluate(el => getComputedStyle(el).backgroundColor), "rgb(185, 191, 193)");
      } else assert(await p.isVisible("dialog[open]"));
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
    if (quiz === "nasa") {
      await p.evaluate(() => grant());
      assert(!(await p.isVisible(".question")));
      await p.evaluate(() => closeAd());
      await p.waitForSelector(".question");
      assert.equal(await p.locator(".halfway").count(), 0);
    } else await finish();
    for (let i = 0; i < 10; i++) {
      await p.waitForSelector("[data-choice]:not([disabled])");
      if (i === 2 && l === "") {
        await p.selectOption(".locale select", "/pt/" + quiz);
        await p.waitForFunction(() => document.documentElement.lang === "pt");
        await p.waitForSelector(".choices");
        assert.equal(await p.locator(".past").count(), 2);
      }
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        l + " " + i,
      );
      if (quiz === "intelligence") {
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
      }
      if (quiz === "nasa") {
        await p.waitForFunction(() => window.scrollY === 0);
        assert(await p.evaluate(() => {
          const choices = document.querySelectorAll(".choices [data-choice]");
          return choices.length === 4 && [...choices].every(button => {
            const rect = button.getBoundingClientRect();
            return rect.top >= 0 && rect.bottom <= innerHeight && rect.height >= 44;
          }) && document.querySelector(".prompt h1").getBoundingClientRect().top >= 0;
        }), `NASA ${l || "en"} question ${i + 1} must fit without scrolling`);
      }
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
    if (quiz === "intelligence") {
      await p.waitForSelector(".result");
      assert.equal(await p.locator(".key section .wrong").count(), 8);
      assert.equal(await p.locator(".key section .right").count(), 8);
      assert.equal(await p.locator(".key button, .halfway").count(), 0);
      assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [3, 3, 1]);
      await p.click("[data-action=restart]");
      await p.waitForSelector(".landing");
      console.log(quiz, l || "en", "passed");
      continue;
    }
    await p.waitForSelector(".halfway");
    await checkCard("#exam .ready");
    await tap("[data-action=grade]", 4);
    await p.evaluate(() => grant());
    assert(!(await p.isVisible(".result")));
    await p.evaluate(() => closeAd());
    await p.waitForSelector(".result");
    await checkCard("#exam .key");
    assert.equal(await p.locator(".key section").count(), 0);
    await tap("[data-action=key]", 5);
    await p.evaluate(() => grant());
    assert.equal(await p.locator(".key section").count(), 0);
    await p.evaluate(() => closeAd());
    await p.waitForSelector(".key section");
    assert.equal(await p.locator(".key section").count(), 8);
    assert.deepEqual(await p.evaluate(() => metric), {
      starts: 5,
      destroyed: 5,
      meta: 1,
      google: 5,
    });
    await p.click("[data-action=restart]");
    await p.waitForSelector(".landing");
    assert.equal(await p.evaluate(() => adRequests), 5);
    console.log(quiz, l || "en", "passed");
  }
  for (const quiz of ["intelligence", "nasa"]) {
    await go("/" + quiz + "?no-fill");
    await p.click(".start");
    if (quiz === "nasa") {
      await p.waitForSelector(".start:enabled");
      assert(await p.isVisible(".landing"));
      assert.match(await p.innerText(".entry-status"), /No ad available/);
    } else await p.waitForSelector(".choices");
    assert.equal(await p.evaluate(() => metric.meta), 0);
  }
  console.log("no fill OK");
  await p.setViewportSize({ width: 375, height: 667 });
  const oguryRequests = [];
  const gumgumRequests = [];
  await p.route("https://g2.gumgum.com/hbid/imp**", async route => {
    const params = new URL(route.request().url()).searchParams;
    gumgumRequests.push(params);
    await route.fulfill({ json: params.get("gdprApplies") === "1" ? {
      ad: { id: 781, price: 4, width: 320, height: 50, markup: "<p>Test</p>" },
      meta: { adomain: ["example.org"] },
    } : {} });
  });
  await p.route("https://mweb-hb.presage.io/**", async route => {
    const request = route.request().postDataJSON();
    oguryRequests.push(request);
    await route.fulfill({ json: {
      id: request.id, cur: "USD",
      seatbid: [{ seat: "ogury", bid: oguryRequests.length === 3 ? [] : request.imp.map((imp, j) => ({
        id: "bid" + j, mtype: 1, impid: imp.id, price: 1.56 + j, adm: "<p>Test</p>",
        ...imp.banner.format[0], crid: "test" + j, adomain: ["example.org"],
      })) }],
    } });
  });
  await go("/intelligence?utm_source=test&manual");
  await p.waitForFunction(() => anchorRequests === 1);
  assert.deepEqual(await p.evaluate(() => [activeAnchors, inlineSlots, adRequests]), [1, 0, 0]);
  assert.deepEqual(oguryRequests[0].imp.map(imp => imp.ext.adUnitId), ["wm-hb-foot-therai-thera-4ae9f2ea5a67"]);
  assert.equal(gumgumRequests.length, 1);
  assert.equal(gumgumRequests[0].get("t"), "r17tdxya");
  assert.equal(gumgumRequests[0].get("pi"), "2");
  assert.equal(await p.evaluate(() => auctions[0].hb_pb), "1.48");
  assert.deepEqual(await p.evaluate(() => rainbowPbjs.adUnits.map(u => u.code)), ["google-anchor"]);
  const modules = await p.evaluate(() => rainbowPbjs.installedModules);
  for (const name of ["consentManagementGpp", "consentManagementTcf", "gppControl_usnat",
    "gppControl_usstates", "gptPreAuction", "storageControl", "tcfControl", "gumgumBidAdapter", "oguryBidAdapter"])
    assert(modules.includes(name), "Missing Prebid module: " + name);
  assert.equal(oguryRequests[0].imp[0].ext.gpid, "/22677279144/display");
  assert.equal(await p.evaluate(() => rainbowPbjs.getConfig("storageControl.enforcement")), "strict");
  assert.equal(await p.evaluate(() => rainbowPbjs.getConfig("userSync.usePoliteSync")), true);
  assert(await p.evaluate(() => document.querySelector("#note").getBoundingClientRect().bottom <= innerHeight - 100));
  await p.click(".start");
  await p.waitForFunction(() => metric.starts === 1);
  await p.evaluate(() => { grant(); closeAd(); });
  await p.waitForSelector(".choices");
  const bank = await p.evaluate(() => JSON.parse(document.querySelector("#quiz-copy").textContent).questions);
  const ids = new Set();
  for (let i = 0; i < bank.length; i++) {
    await p.waitForFunction(n => anchorRequests === n + 1 && displayRequests.length === n, i + 1);
    const [prompt, , index] = bank[i];
    assert.equal(await p.textContent(".prompt h1"), prompt);
    assert.equal(oguryRequests.length, i + 2);
    assert.equal(gumgumRequests.length, i + 2);
    assert.deepEqual(await p.evaluate(() => rainbowPbjs.adUnits.map(u => u.bids.map(b => b.bidder))),
      [["ogury"], ["ogury", "gumgum"]]);
    assert.deepEqual(await p.evaluate(() => rainbowPbjs.adUnits.map(u => u.code)), ["intelligence-inline", "google-anchor"]);
    const req = oguryRequests[i + 1];
    assert.deepEqual(req.imp.map(imp => imp.ext.gpid), [
      "/22677279144/display#intelligence-inline", "/22677279144/display#google-anchor",
    ]);
    assert.equal(req.site.id, "OGY-23DA3DFD891C");
    assert.deepEqual(req.imp.map(imp => [imp.tagid, imp.ext.adUnitId, imp.banner.format[0].w, imp.banner.format[0].h]), [
      ["intelligence-inline","wm-hb-iart-therai-thera-6bce397fe36a",336,280],
      ["google-anchor","wm-hb-foot-therai-thera-4ae9f2ea5a67",320,50],
    ]);
    for (const bid of await p.evaluate(() => auctions.slice(-2))) {
      if (i === 1) assert(!bid.hb_bidder && !bid.hb_adid && !bid.hb_pb);
      else {
        assert.equal(bid.hb_bidder, "ogury");
        assert.equal(bid.hb_pb, bid.id === "google-anchor" ? "2.43" : "1.48");
        assert(bid.hb_adid && !ids.has(bid.hb_adid));
        ids.add(bid.hb_adid);
      }
    }
    assert.deepEqual(await p.evaluate(() => [activeAnchors, inlineSlots, adRequests, pbjs.existing]), [1, 1, 1, true]);
    assert.equal(await p.locator(".prompt + .intelligence-ad + .choices").count(), 1);
    assert.equal(await p.locator(".progress, .dots, .landing").count(), 0);
    assert(await p.evaluate(() => {
      const ad = document.querySelector("#intelligence-inline").getBoundingClientRect();
      const choices = document.querySelector(".choices").getBoundingClientRect();
      const buttons = Array.from(document.querySelectorAll(".choices button"), b => b.getBoundingClientRect());
      return choices.top >= ad.bottom + 16 && ad.width === 336 && ad.height === 280
        && document.querySelector(".prompt").offsetHeight >= 168
        && buttons.every((b, j) => b.width === choices.width && b.height >= 65 && (!j || b.top > buttons[j-1].bottom))
        && document.documentElement.scrollWidth <= innerWidth;
    }), "Check answer layout on question " + (i + 1));
    const choice = (index + Number(i % 4 === 0)) % 4;
    await p.click(`[data-choice="${choice}"]`);
  }
  await p.waitForSelector(".result");
  assert.match(await p.innerText(".result"), /150\/200/);
  assert.equal(await p.locator(".key section").count(), 50);
  assert.deepEqual(await p.evaluate(() => [adRequests, anchorRequests, activeAnchors, inlineSlots]), [1, 201, 0, 0]);
  assert.equal(await p.evaluate(() => rainbowPbjs.adUnits.length), 0);
  await p.click("[data-action=restart]");
  await p.waitForSelector(".landing");
  await p.waitForFunction(() => anchorRequests === 202);
  assert.deepEqual(await p.evaluate(() => [activeAnchors, inlineSlots]), [1, 0]);
  console.log("English Intelligence: 200 in-page auctions, results and free review passed");
  // Simulate a late UK CMP, without ever contacting a live ad endpoint.
  await p.addInitScript(() => {
    if (!location.search.includes("ukcmp")) return;
    window.installCMP = () => {
      let callback;
      window.decide = (eventStatus, allow, gumgum = allow) => callback({
        cmpStatus: "loaded", listenerId: 1, eventStatus, gdprApplies: true,
        tcString: allow ? "simulated-approved" : "simulated-rejected",
        vendor: { consents: { 31: allow, 61: gumgum } },
        purpose: { consents: { 1: true, 2: true, 3: true, 4: true, 7: true, 9: true, 10: true } },
      }, true);
      window.__tcfapi = (command, version, fn) => {
        if (command === "removeEventListener") return fn(true);
        callback = fn;
        window.listening = true;
        window.decide("cmpuishown", false);
      };
    };
  });
  const beforeUK = oguryRequests.length;
  const beforeGum = gumgumRequests.length;
  await go("/intelligence?ukcmp&manual");
  await p.waitForFunction(() => activeAnchors === 1);
  await p.evaluate(() => installCMP());
  await p.waitForFunction(() => window.listening);
  await p.waitForTimeout(12500); // Longer than both the old CMP and ad timers.
  assert.equal(oguryRequests.length, beforeUK);
  assert.equal(gumgumRequests.length, beforeGum);
  assert.equal(await p.evaluate(() => anchorRequests), 0);
  await p.evaluate(() => decide("useractioncomplete", true));
  await p.waitForFunction(() => anchorRequests === 1);
  assert.equal(oguryRequests.length, beforeUK + 1);
  const firstUK = oguryRequests.at(-1);
  assert.equal(firstUK.regs.ext.gdpr, 1);
  assert.equal(firstUK.user.ext.consent, "simulated-approved");
  assert.deepEqual(firstUK.imp.map(i => i.ext.adUnitId), ["wm-hb-foot-therai-thera-4ae9f2ea5a67"]);
  assert.equal(gumgumRequests.length, beforeGum + 1);
  assert.equal(gumgumRequests.at(-1).get("gdprConsent"), "simulated-approved");
  assert.equal(await p.evaluate(() => auctions[0].hb_bidder), "gumgum");
  assert.equal(await p.evaluate(() => auctions[0].hb_pb), "3.80");
  assert.equal(await p.evaluate(() => rainbowPbjs.getConfig("consentManagement.strictStorageEnforcement")), true);
  await p.evaluate(() => decide("useractioncomplete", false));
  assert.equal(await p.evaluate(() => rainbowPbjs.getConfig("deviceAccess")), false);
  await p.click(".start");
  await p.waitForFunction(() => metric.starts === 1);
  await p.evaluate(() => { grant(); closeAd(); });
  await p.waitForFunction(() => anchorRequests === 2);
  assert.equal(oguryRequests.length, beforeUK + 1);
  assert.equal(gumgumRequests.length, beforeGum + 1);
  assert(await p.evaluate(() => auctions.slice(-2).every(b => !b.hb_bidder && !b.hb_pb)));
  await go("/intelligence?ukcmp&decline");
  await p.evaluate(() => installCMP());
  await p.waitForFunction(() => window.listening);
  await p.evaluate(() => decide("tcloaded", false));
  await p.waitForFunction(() => anchorRequests === 1);
  assert.equal(oguryRequests.length, beforeUK + 1);
  assert.equal(gumgumRequests.length, beforeGum + 1);
  for (const oguryOnly of [true, false]) {
    await go("/intelligence?ukcmp&oguryOnly=" + oguryOnly);
    await p.evaluate(() => installCMP());
    await p.waitForFunction(() => window.listening);
    await p.evaluate(allow => decide("tcloaded", allow, !allow), oguryOnly);
    await p.waitForFunction(() => anchorRequests === 1);
    assert.equal(await p.evaluate(() => auctions[0].hb_bidder), oguryOnly ? "ogury" : "gumgum");
    assert.deepEqual(await p.evaluate(() => ["ogury", "gumgum"].map(name => rainbowPbjs.bidderSettings[name].storageAllowed)),
      oguryOnly ? [["cookie"], false] : [false, ["cookie"]]);
  }
  assert.equal(oguryRequests.length, beforeUK + 2);
  assert.equal(gumgumRequests.length, beforeGum + 2);
  console.log("UK consent: late CMP, delayed approval, revocation and saved refusal passed");
  await p.addInitScript(() => {
    const sid = Number(new URLSearchParams(location.search).get("gppTest"));
    if (!sid) return;
    window.ayManagerEnv = { geoInfo: { country: "US", isEEAOrUK: false } };
    const pingData = {
      cmpStatus: "loaded", signalStatus: "ready", gppVersion: "1.1",
      applicableSections: [sid], gppString: "test-gpp-" + sid,
      parsedSections: { [sid === 7 ? "usnat" : "usca"]: [{
        Version: 1, Gpc: 0, KnownChildSensitiveDataConsents: [0, 0], SensitiveDataProcessing: Array(12).fill(0),
      }] },
    };
    window.__gpp = (cmd, callback) => {
      if (cmd === "ping") callback(pingData, true);
      if (cmd === "addEventListener") callback({ eventName: "listenerRegistered", pingData, listenerId: 1 }, true);
    };
  });
  for (const sid of [7, 8]) {
    await go("/intelligence?gppTest=" + sid);
    await p.waitForFunction(() => anchorRequests === 1);
    assert.equal(oguryRequests.at(-1).regs.gpp, "test-gpp-" + sid);
    assert.deepEqual(oguryRequests.at(-1).regs.gpp_sid, [sid]);
    assert.equal(gumgumRequests.at(-1).get("gppString"), "test-gpp-" + sid);
    assert.equal(gumgumRequests.at(-1).get("gppSid"), String(sid));
  }
  console.log("US national and state GPP signals reached both adapters");
  await Promise.all(["", "/pt", "/fr", "/de", "/es", "/it"].map(async (prefix, i) => {
    const tab = await browser.newPage({ hasTouch: true });
    tab.on("pageerror", error => errors.push(error.message));
    await tab.route("**/*", r => new URL(r.request().url()).origin === base ? r.continue() : r.abort());
    await tab.addInitScript(mockAds);
    await tab.setViewportSize({ width: [390, 360, 320, 375, 414, 1280][i], height: 800 });
    await tab.goto(base + prefix + "/fishing" + (i ? "?utm=test&manual" : ""));
    assert.equal(await tab.isVisible("header"), !i);
    assert.equal(await tab.locator(".start, header .btn").count(), 0);
    const click = () => tab.click('[data-action="grade"]');
    const counters = () => tab.evaluate(() => [adRequests, metric.meta, metric.starts]);
    const questions = await tab.evaluate(() => JSON.parse(document.querySelector("#quiz-copy").textContent).questions);
    const checkProgress = async n => assert(await tab.evaluate(n => {
      const { skills, labels } = JSON.parse(document.querySelector("#quiz-copy").textContent);
      const bar = document.querySelector(".fishing-progress");
      return bar.value === n + 1 && bar.max === 30 &&
        bar.getAttribute("aria-label") === labels["Your Progress"] &&
        document.querySelector(".counter").textContent === labels["Question %n"].replace("%n", n + 1) &&
        document.querySelector(".prompt .tag").textContent === skills[Math.floor(n / 10)];
    }, n), prefix + " fishing progress at " + (n + 1));
    for (let n = 0; n < 30; n++) {
      await tab.waitForSelector("[data-choice]:enabled");
      await checkProgress(n);
      assert.equal(await tab.locator(".choices button").count(), 3);
      assert.equal(await tab.evaluate(() => inlineSlots), 1);
      assert.equal(await tab.evaluate(() => adRequests), 0);
      if (n < 20) await tab.locator(".catch-photo").evaluate(img => img.decode());
      assert.equal(await tab.evaluate(() => anchorRequests), i === 5 ? 0 : n + 1);
      assert.equal(await tab.locator(".prompt + .choices + .fishing-ad > #fish-next").count(), 1);
      if (i === 1) assert.equal(await tab.locator(".fishing-ad[hidden]").count(), n === 3 ? 1 : 0);
      assert.equal(await tab.locator('[data-action="next"]').count(), 0);
      assert(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const chosen = (questions[n][2] + Number(n >= 21)) % 3;
      await tab.click('[data-choice="' + chosen + '"]');
      if (!i && n === 2) {
        await tab.selectOption(".locale select", "/pt/fishing");
        await tab.waitForSelector("html[lang=pt] .question");
      }
      assert.equal(await tab.locator(".picked").count(), 1);
      assert.equal(await tab.locator(".right, .wrong, .scores, .key, .result, #streak").count(), 0);
      assert.equal(await tab.evaluate(() => anchorRequests), i === 5 ? 0 : n + 1);
      await checkProgress(n);
      assert.deepEqual(await tab.evaluate(() => displayRequests), Array(n+1).fill("fish-next"));
      assert.equal(await tab.locator('.fishing-ad + [data-action="next"]').count(), 1);
      if (i === 1) await tab.evaluate(empty => { window.emptyDisplay = empty; }, n === 2);
      if (!i && n <= 1) {
        const clearOfAds = () => tab.waitForFunction(() => {
          const box = document.querySelector('[data-action="next"]').getBoundingClientRect();
          const restart = document.querySelector('[data-action="restart"]').getBoundingClientRect();
          const ad = document.querySelector("#fish-next > div").getBoundingClientRect();
          return box.top >= ad.bottom + 32 && box.top >= 0 && box.bottom <= innerHeight - 160 && restart.top >= innerHeight;
        });
        await clearOfAds();
        await tab.locator("#fish-next > div").evaluate(ad => {
          ad.style.transformOrigin = "top center";
          ad.style.transform = "scale(" + innerWidth / ad.offsetWidth + ")";
        });
        await clearOfAds();
        await tab.locator("#fish-next > div").evaluate(ad => {
          ad.style.transform = "none";
          ad.style.height = "600px";
        });
        await clearOfAds();
      }
      await tab.click('[data-action="next"]');
    }
    await tab.waitForSelector('[data-action="grade"]');
    assert.equal(await tab.evaluate(() => inlineSlots), 0);
    assert.equal(await tab.evaluate(() => activeAnchors), 0);
    assert.equal(await tab.evaluate(() => anchorRequests), i === 5 ? 0 : 30);
    assert.deepEqual(await counters(), [0,0,0]);
    if (i === 5) {
      await tab.evaluate(() => window.noAd = true);
      await click();
      await tab.waitForSelector(".result");
      assert.deepEqual(await counters(), [1,0,0]);
    } else {
      await click();
      await tab.waitForFunction(() => metric.starts === 1);
      assert.deepEqual(await counters(), [1,1,1]);
      if (!i) {
        await tab.evaluate(() => closeAd());
        assert.equal(await tab.locator(".halfway, .result").count(), 0);
        await click();
        await tab.waitForFunction(() => metric.starts === 2);
        assert.deepEqual(await counters(), [2,1,2]);
      }
      await tab.evaluate(() => grant());
      assert.equal(await tab.locator(".halfway").count(), 0);
      await tab.evaluate(() => closeAd());
      await tab.waitForSelector(".halfway");
      await click();
      await tab.waitForFunction(n => metric.starts === n, i ? 2 : 3);
      await tab.evaluate(() => grant());
      assert.equal(await tab.locator(".result").count(), 0);
      await tab.evaluate(() => closeAd());
      await tab.waitForSelector(".result");
      assert.deepEqual(await counters(), i ? [2,1,2] : [3,1,3]);
    }
    assert.equal(await tab.locator(".key section").count(), 9);
    assert.equal(await tab.locator(".key button").count(), 0);
    assert.deepEqual(await tab.locator(".scores div b").allTextContents(), ["10/10","10/10","1/10"]);
    assert.match(await tab.innerText(".result.pass"), /21.*30/);
    await tab.click('[data-action="restart"]');
    assert.equal(await tab.evaluate(() => activeAnchors), i === 5 ? 0 : 1);
    assert.equal(await tab.evaluate(() => anchorRequests), i === 5 ? 0 : 31);
    await checkProgress(0);
    assert.equal(await tab.locator(".choices button").count(), 3);
    await tab.close();
  }));
  console.log("Fishing: 3 x 10, single display and footer, Next, two results rewards, QuizStart, review and restart passed");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
