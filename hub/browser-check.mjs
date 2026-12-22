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
    window.interstitial = { slots: 0, displays: 0, refreshes: 0 };
    let active;
    window.slotEvent = (kind, props) => listeners[kind]?.forEach(fn => fn({ slot: active, ...props }));
    window.inlineSlots = 0;
    window.fbq = (method, event) => {
      if (method === "trackCustom" && event === "QuizStart") metric.meta++;
    };
    window.gtag = () => metric.google++;
    const service = {
      isInitialLoadDisabled: () => location.search.includes("manual"),
      getSlots: () => active ? [active] : [],
      refresh([slot]) {
        if (slot.format !== 2) throw Error("Unexpected refresh");
        interstitial.refreshes++;
      },
      addEventListener: (k, fn) => (listeners[k] ??= new Set()).add(fn),
      removeEventListener: (k, fn) => listeners[k].delete(fn),
    };
    window.googletag = {
      pubadsReady: true,
      cmd: { push: (f) => f() },
      pubads: () => service,
      enums: { OutOfPageFormat: { REWARDED: 1, INTERSTITIAL: 2 } },
      defineSlot() { window.inlineSlots++; return null; },
      defineOutOfPageSlot(path, format) {
        if (path === "/22677279144/display" && format === 2) {
          interstitial.slots++;
          if (location.search.includes("unsupported")) return null;
          if (active) throw Error("Duplicate interstitial");
          const id = "test-slot-" + interstitial.slots;
          return active = { format, getSlotElementId: () => id, addService() {}, setConfig(options) {
            if (Object.values(options.interstitial.triggers).some(Boolean)) throw Error("Unexpected trigger");
          } };
        }
        if (path !== "/22677279144/rewarded" || format !== 1) throw Error("Unexpected ad placement");
        return { addService() {} };
      },
      destroySlots([slot]) {
        if (slot.format === 2) {
          if (slot !== active || window.refuseDestroy) return false;
          active = null;
        }
        metric.destroyed++;
        return true;
      },
      display(slot) {
        if (slot.format === 2) {
          interstitial.displays++;
          slotEvent("slotRequested");
          slotEvent("slotRenderEnded", { isEmpty: false });
          return;
        }
        window.adRequests++;
        const emit = (name, obj = {}) =>
          listeners[name]?.forEach((fn) => fn({ slot, ...obj }));
        if (window.noAd || location.search === "?no-fill") {
          emit("slotRenderEnded", { isEmpty: true });
          return;
        }
        emit("rewardedSlotReady", {
          makeRewardedVisible() {
            metric.starts++;
            window.grant = () => emit("rewardedSlotGranted");
            window.closeAd = () => emit("rewardedSlotClosed");
            return true;
          },
        });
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
  const guideNote = "One short ad first, then start.";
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
    assert.equal(await link.count(), hasUTM ? 1 : 0);
    const gallery = hasUTM && !["/mobilityscooter", "/hearingaids", "/dentalimplants", "/courses"].includes(url.pathname);
    assert.equal(await p.isVisible("#guide-rest"), gallery || !hasUTM);
    assert.equal(await p.isVisible("#beach-guide .lead"), true);
    assert.equal(await p.evaluate(() => interstitial.slots), Number(hasUTM));
    if (!hasUTM) return;
    assert.equal(await p.evaluate(() => interstitial.displays), Number(!url.search.includes("unsupported")));
    assert.equal(await p.evaluate(() => interstitial.refreshes), Number(url.search.includes("manual")));
    assert.equal(await p.locator('a:not([data-google-interstitial="false"])').count(), 1);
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
      window.beforeContinue = [scrollY, adRequests, interstitial.slots];
    }, { once: true }));
    await link.click();
    await p.waitForURL(base + url.pathname);
    await p.waitForSelector("#guide-rest");
    assert.equal(await link.count(), 0);
    assert.deepEqual(await p.evaluate(() => [scrollY, adRequests, interstitial.slots]), await p.evaluate(() => window.beforeContinue));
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
  for (const [query, answer] of [["?flow=2", "Yes"], ["?utm_source=test&flow=2", "No"]]) {
    await go("/beaches" + query);
    await p.waitForLoadState("networkidle");
    assert.equal(await p.innerText("#beach-prompt"), "Do You Know What Really Happens At Adults-Only Beaches?");
    assert.equal(await p.innerText("#poll-note"), guideNote);
    assert(!(await p.isVisible("#beach-unlock")));
    assert(!(await p.isVisible("#beach-guide")));
    const choice = p.getByRole("button", { name: answer, exact: true });
    await p.mouse.click(5, 5);
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts]), [0, 0]);
    await choice.click();
    await p.evaluate(() => document.querySelectorAll(".beach-options button").forEach(b => b.click()));
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts]), [1, 1]);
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
    assert.equal(await p.evaluate(() => interstitial.slots), 0);
    await p.evaluate(() => closeAd());
    await p.waitForSelector("#beach-guide");
    assert.equal(await p.locator("#beach-gate").count(), 0);
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts]), [3, 2]);
    await checkReading();
    await p.evaluate(() => sessionStorage.removeItem("hub:beaches:v1"));
  }
  await go("/beaches?utm_source=test");
  await p.waitForLoadState("networkidle");
  assert(!(await p.isVisible("#beach-question")));
  assert(!(await p.isVisible("header")));
  assert(!(await p.isVisible("#beach-guide")));
  await p.mouse.click(10, 10);
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts]), [0, 0]);
  assert.equal(await p.innerText(".start"), "SEE NOW");
  assert.equal(await p.locator("#beach-gate progress").count(), 0);
  assert(!(await p.isVisible("#count")));
  assert.equal(await p.innerText("#note"), guideNote);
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
  };
  await watch(".start");
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts]), [1, 1]);
  await p.evaluate(() => closeAd());
  await p.waitForSelector("[role=status]:not(:empty)");
  await p.evaluate(() => window.noAd = true);
  await tapButton(".start");
  await p.waitForFunction(() => document.querySelector("#beach-unlock [role=status]").textContent.includes("No ad"));
  await p.evaluate(() => window.noAd = false);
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
    assert.equal(await p.evaluate(() => interstitial.slots), 0);
    assert.equal(await p.evaluate(() => inlineSlots), 0);
    await p.evaluate(() => closeAd());
    await p.waitForSelector("#beach-guide");
    assert.equal(await p.locator("#beach-gate").count(), 0);
    assert.equal(await p.evaluate(() => adRequests), before + 1);
    await checkReading();
  };
  await unlockOnce("#beach-unlock h2");
  assert.equal(await p.locator("#guide-rest a").count(), 10);
  assert(!(await p.isVisible(".start")));
  for (const [width, query] of [[320, "manual"], [390, "mobile"]]) {
    await p.setViewportSize({ width, height: 780 });
    await p.evaluate(() => sessionStorage.removeItem("hub:beaches:v1"));
    await go("/beaches?utm=" + query);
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
    ["/photos", "Recover Old Photos", "How to Recover Old Photos"],
    ["/apartments", "Apartments For Rent", "Apartments for Rent With No Deposit"],
    ["/perfectly", "Perfectly Timed Photos", "Perfectly Timed Photos", "SEE NOW", "rgb(197, 20, 54)"],
    ["/future", "How Will You Look At 80?", "How Will You Look At 80?", "SEE YOURSELF", "rgb(98, 50, 189)"],
    ["/soulmate", "Want To Know The Name Of Your Soulmate?", "Want To Know The Name Of Your Soulmate?", "FIND OUT", "rgb(195, 27, 89)"],
    ["/marry", "Who Will You Marry?", "Who Will You Marry?", "FIND OUT", "rgb(213, 16, 57)"],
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
    assert.equal(await p.textContent("#count"), path === "/apartments" ? "No Deposit Needed" : "");
    assert.equal(await p.innerText(".start"), cta);
    assert.equal(await p.locator(".start").evaluate(el => getComputedStyle(el).backgroundColor), colour);
    await checkGuideCard();
    await unlockOnce(".start");
    await go(path + "?utm");
    await p.waitForSelector("#beach-guide");
    assert.equal(await p.evaluate(() => adRequests), 0);
    await checkReading();
    if (path === "/future") {
      const requests = await p.evaluate(() => adRequests);
      await p.tap('#portrait-options [value="curls"]');
      await p.tap('#portrait-options [value="frames"]');
      await p.tap("#portrait-reveal");
      assert(await p.isVisible("#portrait-studio svg.older .lines"));
      assert(await p.isVisible("#portrait-studio .curls"));
      assert(await p.isVisible("#portrait-studio .frames"));
      assert.match(await p.innerText("#portrait-story"), /frames/);
      await p.tap("#portrait-reveal");
      assert(await p.isVisible("#portrait-options"));
      assert.equal(await p.evaluate(() => adRequests), requests);
    }
    if (path === "/soulmate") {
      const requests = await p.evaluate(() => adRequests);
      const names = new Set();
      for (const month of await p.locator(".months button").all()) {
        for (const meeting of await p.locator("#meeting button").all()) {
          await month.tap();
          await meeting.tap();
          names.add(await p.innerText("#letter h2"));
          assert.match(await p.innerText("#postscript"), /^P\.S\. .+/);
          await p.tap("#letter button");
        }
      }
      assert.equal(names.size, 36);
      assert.equal(await p.evaluate(() => adRequests), requests);
    }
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
  const requestsAtUnlock = await p.evaluate(() => adRequests);
  for (const [choices, expected] of [
    [Array(5).fill("explorer"), "The Explorer"],
    [Array(5).fill("anchor"), "The Steady Partner"],
    [Array(5).fill("wit"), "The Best Friend"],
    [["wit", "romantic", "explorer", "wit", "romantic"], "The Thoughtful Romantic"],
  ]) {
    for (const [i, value] of choices.entries()) {
      assert.equal(await p.innerText("#match .progress strong"), `Question ${i + 1} of 5`);
      await p.tap(`#match .question:visible button[value="${value}"]`);
    }
    assert.equal(await p.innerText("#match-result h2"), expected);
    await p.click("#match-result button");
  }
  assert.equal(await p.evaluate(() => adRequests), requestsAtUnlock);
  console.log("Partner profiles, tie-break and replays without extra ads passed");
  await p.evaluate(() => sessionStorage.clear());
  await go("/article?utm_source=example&utm_campaign=summer&flow=2&fbclid=example");
  assert.equal(await p.innerText("#beach-unlock h2"), "Your Content Is Ready");
  assert.equal(await p.locator(".start").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(197, 20, 54)");
  assert(!(await p.isVisible(".article-directory")));
  await watch(".start");
  await p.evaluate(() => grant());
  assert(!(await p.isVisible(".article-directory")));
  assert.equal(await p.evaluate(() => interstitial.slots), 0);
  await p.evaluate(() => closeAd());
  await p.waitForSelector(".article-directory");
  assert.deepEqual(await p.evaluate(() => [adRequests, inlineSlots, interstitial.displays]), [1, 0, 1]);
  assert.equal(await p.locator("#guide-display").count(), 0);
  const links = p.locator(".article-directory .entry");
  let completed = 0;
  assert.equal(await p.innerText("#read-count"), "0 of 10 read");
  assert.equal(await links.count(), 10);
  assert.equal(await p.locator('a:not([data-google-interstitial="false"])').count(), 10);
  for (const item of await links.all()) {
    const href = new URL(await item.getAttribute("href"));
    assert.equal(href.search, "?utm_source=example&utm_campaign=summer");
    await item.click();
    await p.waitForURL(href.href);
    await p.waitForSelector(".slide-controls");
    assert.equal(await p.evaluate(() => adRequests), 0);
    assert.equal(await p.innerText(".slide-bar a"), "All articles");
    await p.click(".slide-controls [rel=next]");
    await p.waitForSelector(".slide-controls [rel=prev]:visible");
    await p.goBack();
    await p.waitForSelector("#beach-guide .lead");
    await p.goForward();
    await p.waitForSelector(".slide-controls [rel=prev]:visible");
    await p.reload();
    await p.waitForSelector(".slide-controls [rel=prev]:visible");
    assert.match(await p.innerText(".slide-bar span"), /slide 2 of /i);
    const total = Number((await p.innerText(".slide-bar span")).split(" ").at(-1));
    if (total > 2) await p.goto(href.href + "&slide=" + total);
    await p.waitForSelector(".portal-return");
    assert.equal(await p.innerText(".portal-return"), "Back to Articles");
    await p.click(".portal-return");
    await p.waitForSelector("#read-count:not(:empty)");
    assert.equal(await p.innerText("#read-count"), ++completed + " of 10 read");
    assert(await item.evaluate(el => el.classList.contains("read")));
    assert.equal(new URL(p.url()).search, href.search);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await p.evaluate(() => adRequests), 0);
  }
  await go("/courses?utm");
  assert(await p.isVisible("#beach-gate"));
  await go("/article");
  await p.waitForSelector("#read-count:not(:empty)");
  await links.first().click();
  await p.waitForURL(base + "/beaches");
  assert.equal(await p.locator(".slide-controls").count(), 0);
  assert(await p.isVisible("#guide-rest h2:last-of-type"));
  await p.click(".portal-return");
  await p.waitForURL(base + "/article");
  await p.waitForSelector(".article-directory");
  assert.equal(await p.evaluate(() => adRequests), 0);
  await go("/beaches?utm=manual");
  const forward = p.locator(".slide-controls [rel=next]");
  await forward.click();
  assert.equal(await p.evaluate(() => interstitial.slots), 1);
  await p.evaluate(() => {
    window.firstSlot = googletag.pubads().getSlots()[0];
    slotEvent("slotVisibilityChanged", { inViewPercentage: 100 });
    slotEvent("impressionViewable");
    history.replaceState(null, "", "#google_vignette");
    slotEvent("slotVisibilityChanged", { inViewPercentage: 0 });
    dispatchEvent(new Event("hashchange"));
  });
  assert.equal(await p.evaluate(() => metric.destroyed), 0);
  await p.evaluate(() => {
    history.replaceState(null, "", location.pathname + location.search);
    dispatchEvent(new Event("hashchange"));
    slotEvent("slotVisibilityChanged", {slot: firstSlot, inViewPercentage: 0});
    dispatchEvent(new Event("hashchange"));
  });
  assert.deepEqual(await p.evaluate(() => [interstitial.slots, interstitial.refreshes, metric.destroyed]), [2, 2, 1]);
  await p.evaluate(() => slotEvent("slotRenderEnded", { isEmpty: true }));
  await p.click("[rel=prev]");
  assert.equal(await p.evaluate(() => interstitial.slots), 2);
  await forward.click();
  assert.deepEqual(await p.evaluate(() => [interstitial.slots, metric.destroyed]), [3, 2]);
  await p.evaluate(() => {
    window.refuseDestroy = true;
    slotEvent("slotRenderEnded", { isEmpty: true });
  });
  await forward.click();
  assert.equal(await p.evaluate(() => interstitial.slots), 3);
  assert.equal(new URL(p.url()).searchParams.get("slide"), "3");
  console.log("Article collection: one reward, ten links, campaign slides, reload and direct access passed");
  for (const l of ["", "/pt", "/fr", "/de", "/es", "/it"]) {
    await go(l + "/intelligence?utm_source=test");
    await p.waitForLoadState("networkidle");
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [0, 0, 0]);
    assert(!(await p.isVisible("header")));
    const tap = async (sel, n) => {
      await p.click(sel);
      await p.waitForFunction((n) => metric.starts === n, n);
    };
    const finish = () =>
      p.evaluate(() => {
        grant();
        closeAd();
      });
    await checkCard("#exam .cover");
    await tap(".start", 1);
    assert.deepEqual(await p.evaluate(() => [adRequests, metric.meta]), [1, 1]);
    await p.evaluate(() => closeAd());
    assert(await p.isVisible(".landing"));
    await tap(".start", 2);
    await finish();
    for (let i = 0; i < 10; i++) {
      await p.waitForSelector("[data-choice]:not([disabled])");
      if (i === 2 && l === "") {
        await p.selectOption(".locale select", "/pt/intelligence");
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
      await p.click('[data-choice="0"]');
    }
    await p.waitForSelector("[data-action=grade]");
    await checkCard("#exam .ready");
    await tap("[data-action=grade]", 3);
    await p.evaluate(() => grant());
    assert(!(await p.isVisible(".halfway")));
    await p.evaluate(() => closeAd());
    await p.waitForSelector(".halfway");
    await checkCard("#exam .ready");
    await tap("[data-action=grade]", 4);
    await finish();
    await p.waitForSelector(".result");
    await checkCard("#exam .key");
    await tap("[data-action=key]", 5);
    await finish();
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
    console.log(l || "en", "passed");
  }
  await go("/intelligence?no-fill");
  await p.click(".start");
  await p.waitForSelector(".choices");
  assert.equal(await p.evaluate(() => metric.meta), 0);
  console.log("no fill OK");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
