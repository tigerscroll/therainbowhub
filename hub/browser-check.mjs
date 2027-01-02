// Run with npm run preview in a separate terminal. No live ad or tracking requests.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:" + (process.env.PORT || 4280);
const challenge = process.env.CHALLENGE || "intelligence";
const plumber = challenge === "plumber";
const intelligence = challenge === "intelligence";
assert(plumber || intelligence || challenge === "engineer");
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
  const go = (key) => p.goto(base + key, {waitUntil: "domcontentloaded"});
  await p.setViewportSize({ width: 360, height: 800 });
  for (const path of ["/", "/jobs", "/jobs/engineering", "/jobs/nurse", "/topics", "/guides", "/tools", "/engineer", "/plumber", "/examples"]) {
    await go(path);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
    const text = (await p.innerText("body")).replace("Intelligence Test", "");
    if (path !== "/engineer") assert.doesNotMatch(path === "/plumber" ? text.replace("Start Test", "") : text, /\b(quiz|test)\b/i);
  }
  await go("/");
  assert.equal((await p.locator('header a[href="/engineer"]').textContent()).trim(), "Intelligence Test →");
  await p.fill(".job-search input","nurse");
  await p.click(".job-search button");
  await p.waitForLoadState("load");
  assert.equal(await p.locator(".entry:visible").count(), 1);
  await p.click(".entry:visible");
  assert.equal(await p.innerText("h1"), "Nurse");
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
      if (method === "init") metric.pixel = event;
      else if (method === "trackCustom" && event === "QuizStart") metric.meta++;
      else if (method === "trackCustom" || (method === "track" && event !== "PageView")) metric.unexpected = event;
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
  // Serve our local preview under the production origin. Fulfil the postback
  // locally too; never send test conversions, ad impressions or pixel events.
  const postbacks = [];
  const origin = "https://therainbowhub.com";
  await p.route(origin + "/**", async route => {
    const url = new URL(route.request().url());
    const response = await p.request.get(base + url.pathname + url.search);
    await route.fulfill({ response });
  });
  await p.route("https://us.ahows.co/**", async route => {
    const req = route.request();
    postbacks.push([req.method(), req.url(), req.headers().referer]);
    await route.fulfill({ status: 204 });
  });
  const campaign = "?utm_source=ra&utm_campaign=123&utm_content=456&utm_ra_click_id=";
  const first = p.locator(".beach-options button").first();
  const click = "synthetic-123%2Babc%3D";
  await p.goto(origin + "/beach" + campaign + click + "&delayed=1");
  await first.click();
  await p.waitForFunction(() => !!window.releaseAd);
  assert.equal(postbacks.length, 0);
  await p.evaluate(() => { window.failStart = true; releaseAd(); });
  await p.waitForSelector("#beach-entry [role=status]:not(:empty)");
  assert.equal(postbacks.length, 0);
  await p.evaluate(() => { window.failStart = false; });
  await first.click();
  const sent = p.waitForResponse("https://us.ahows.co/**", {timeout: 3000});
  await p.evaluate(() => releaseAd());
  await sent;
  assert.equal(await p.evaluate(() => metric.meta), 1);
  assert.deepEqual(postbacks, [["GET", "https://us.ahows.co/log?action=conversion&key=" + click, undefined]]);
  await p.evaluate(() => closeAd());
  await first.click();
  await p.evaluate(() => { releaseAd(); grant(); closeAd(); });
  for (let i = 0; i < 2; i++) {
    await p.click("#beach-continue");
    await p.evaluate(() => { releaseAd(); grant(); closeAd(); });
  }
  await p.waitForSelector("#beach-rest");
  assert.equal(await p.evaluate(() => metric.meta), 1);
  assert.equal(postbacks.length, 1);
  for (const path of [
    "/beach" + campaign + click, "/beach" + campaign, "/beach" + campaign + "[CLICK_ID]",
    "/beach?utm_source=richads&utm_ra_click_id=old-source",
    "/beach?utm_source=meta&utm_ra_click_id=wrong", "/beach?utm_ra_click_id=alone",
    "/beach" + campaign + "one&utm_ra_click_id=two", "/hotels" + campaign + "other",
    "/en/engineer" + campaign + "engineer",
  ]) {
    await p.goto(origin + path);
    await first.click();
    await p.waitForFunction(() => !!window.grant);
    await p.evaluate(() => { grant(); closeAd(); });
    await p.waitForSelector("#beach-entry.next-loading");
    assert.equal(await p.evaluate(() => metric.meta), 1, path);
    assert.equal(postbacks.length, 1, path);
  }
  await p.goto(origin + "/beach" + campaign + "second");
  await p.evaluate(() => { window.initMetaPixel = () => { throw Error("Blocked Meta"); }; });
  await Promise.all([p.waitForResponse("https://us.ahows.co/**", {timeout: 3000}), first.click()]);
  assert.equal(postbacks.length, 2);
  assert.equal(postbacks[1][1], "https://us.ahows.co/log?action=conversion&key=second");
  console.log("RichAds: first visible beach ad only, retries, repeat clicks, source checks and independent Meta verified");
  if (process.env.RICHADS_ONLY) {
    assert.deepEqual(errors, []);
    await browser.close();
    process.exit(0);
  }
  for (const path of ["/nursing", "/surgeries", "/beach", "/hotels", "/events", "/stream", "/pt", "/allinclusive"]) {
    await go(path + "?fbclid=only");
    assert(await p.isVisible("body > header"));
    assert.equal((await p.locator("#beach-story").boundingBox()).width, p.viewportSize().width);
    assert(await p.isVisible("#beach-rest"));
    assert(!(await p.isVisible("#beach-entry")));
    const answers = p.locator(".beach-options [data-open]");
    const next = p.locator("#beach-continue");
    const meter = p.locator("#beach-meter");
    for (const [retry, param] of ["utm_source=preview", "UTM"].entries()) {
      await go(path + "?" + param);
      assert(!(await p.isVisible("body > header")));
      assert.equal(await p.innerText("#beach-title"), "Are You Over 18?");
      assert.equal(await p.innerText("#beach-note"), "Watch three short ads to continue.");
      const note = await p.locator("#beach-entry > #beach-note").boundingBox();
      assert(note.y > p.viewportSize().height - 80 && note.y + note.height <= p.viewportSize().height);
      assert.deepEqual(await answers.allInnerTexts(), ["Yes"]);
      const fontSize = el => getComputedStyle(el).fontSize;
      const yesSize = await answers.evaluate(fontSize);
      assert.equal(await answers.evaluate(el => getComputedStyle(el).animationName), "beach-yes-pulse");
      assert.equal(await p.locator("#beach-entry button:visible").count(), 1);
      const labelHeight = el => el.querySelector("span").getBoundingClientRect().height;
      const yesHeight = await answers.evaluate(labelHeight);
      assert.equal((await answers.boundingBox()).width, (await p.locator(".beach-card").boundingBox()).width);
      assert.equal(await p.locator("#beach-entry").evaluate(el => getComputedStyle(el).outlineStyle), "none");
      assert(!(await next.isVisible()));
      assert(!(await meter.isVisible()));
      assert.deepEqual(await p.evaluate(() => [metric.meta, adRequests]), [0, 0]);
      for (const step of [0, 1, 2]) {
        const start = step ? next : answers;
        assert.equal(await p.locator("#beach-entry a").count(), 0);
        await p.keyboard.press("Escape");
        assert(await start.isVisible());
        assert(!(await p.isVisible("#beach-story, body > footer")));
        if (retry) {
          await start.tap();
          await p.evaluate(() => closeAd());
          await p.waitForSelector("#beach-entry [role=status]:not(:empty)");
          assert.equal(await start.innerText(), step ? "Continue" : "Yes");
          assert.equal(await meter.isVisible(), Boolean(step));
        }
        await start.tap();
        assert(await start.isDisabled());
        assert.equal(await start.evaluate(fontSize), yesSize);
        assert.equal(await start.evaluate(labelHeight), yesHeight);
        assert.equal(await start.evaluate(el => getComputedStyle(el).animationName), "none");
        assert.deepEqual(await p.evaluate(() => [metric.pixel, metric.meta]), ["843363384736830", 1]);
        await p.evaluate(() => grant());
        assert.equal(await meter.evaluate(el => el.value), step);
        assert.equal(await meter.evaluate(el => !el.parentElement.hidden), Boolean(step));
        assert(!(await p.isVisible("#beach-rest")));
        await p.evaluate(() => closeAd());
        await p.waitForSelector("#beach-entry.next-loading");
        assert.equal(await p.locator("#beach-entry [role=status]").evaluate(fontSize), yesSize);
        assert(!(await p.isVisible("#beach-story, body > footer")));
        assert(!(await p.isVisible("#beach-continue")));
        if (step < 2) {
          await meter.waitFor();
          assert.equal(await p.innerText("#beach-progress label"), step ? "67% complete" : "33% complete");
          assert.equal(await meter.evaluate(el => el.position), (step + 1) / 3);
          assert.equal(await p.innerText("#beach-title"), step ? "Almost there!" : "Great start!");
          assert(await p.isVisible(".beach-success"));
          assert(!(await answers.first().isVisible()));
          assert.equal(await next.innerText(), "Continue");
          assert.equal(await next.evaluate(el => getComputedStyle(el).outlineStyle), "none");
          assert.equal(await p.innerText("#beach-note"), step
            ? "Watch one more short ad to unlock the article."
            : "Watch 2 more short ads to unlock the article.");
          assert(!(await p.isVisible("#beach-rest")));
          assert.equal(await p.evaluate(() => adRequests), (step + 1) * (1 + retry));
        }
      }
      await p.waitForSelector("#beach-rest");
      assert.equal(await p.evaluate(() => metric.meta), 1);
      assert(!(await p.isVisible("body > header")));
      assert(await p.isVisible("#beach-intro h1"));
      assert.equal(await p.evaluate(() => adRequests), 3 * (1 + retry));
      assert.equal(await p.locator("#beach-rest h2").count(), 11);
      const medical = path === "/nursing" || path === "/surgeries";
      const images = p.locator("#beach-rest figure img[alt]");
      assert.equal(await images.count(), medical ? 1 : 10);
      if (medical) {
        await images.first().evaluate(img => img.decode());
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
      }
    }
    await go(path + "?utm=no-fill");
    await p.evaluate(() => window.noAd = true);
    await answers.tap();
    await p.waitForSelector("#beach-entry [role=status]:not(:empty)");
    assert(!(await meter.isVisible()));
    assert(!(await p.isVisible("#beach-story")));
    assert.equal(await p.evaluate(() => metric.meta), 0);
    await p.evaluate(() => window.noAd = false);
    await answers.tap();
    await p.evaluate(() => { grant(); closeAd(); });
    await meter.waitFor();
    await p.evaluate(() => window.noAd = true);
    await next.tap();
    await p.waitForSelector("#beach-entry [role=status]:not(:empty)");
    assert(await meter.isVisible());
    assert(!(await p.isVisible("#beach-story")));
    assert.equal(await p.evaluate(() => metric.meta), 1);
  }
  if (process.env.ARTICLES_ONLY) {
    assert.deepEqual(errors, []);
    console.log("All articles: direct entry, campaign landing, three rewards, retries and no-fill passed");
    await browser.close();
    process.exit(0);
  }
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
  for (const path of ["/article?utm=test", "/beaches?flow=2"]) {
    assert.equal((await go(path)).status(), 404);
    assert.equal(await p.locator("#exam, #beach-gate").count(), 0);
  }
  for (const path of ["/intelligence", "/de/intelligence", "/fishing", "/de/nasa"]) {
    await go(path + "?utm_source=test");
    assert.equal(p.url(), base + "/engineer?utm_source=test");
  }
  if (challenge === "engineer") {
    await go("/en/engineer?utm_source=test&manual&delayed");
    assert(!(await p.isVisible("header")));
    const choices = p.locator("#exam [data-open]");
    const {questions} = await p.locator("#quiz-copy").evaluate(el => JSON.parse(el.textContent));
    assert.equal(await p.evaluate(() => adRequests), 0);
    await p.tap("#beach-title");
    assert.equal(await p.evaluate(() => adRequests), 0);
    const finish = async cancel => {
      await p.waitForFunction(() => !!window.releaseAd);
      await p.evaluate(() => { releaseAd(); delete window.releaseAd; });
      assert(await p.isHidden("#beach-entry"));
      if (!cancel) {
        await p.evaluate(() => grant());
        assert(await p.isHidden("#beach-entry"));
      }
      await p.evaluate(() => closeAd());
    };
    const breaks = [];
    for (const [i, [prompt, options, answer]] of questions.entries()) {
      const n = i + 1;
      await p.waitForFunction(n => document.querySelector("#question-number")?.textContent === "Question " + n, n);
      assert.equal(await p.innerText("#beach-title"), prompt);
      assert.deepEqual(await choices.allInnerTexts(), options);
      assert.equal(await p.innerText("#beach-note") !== "", [1,10,20,30,40,50].includes(n));
      assert(await choices.evaluateAll(btns => btns.every(b => b.getBoundingClientRect().bottom <= innerHeight && b.scrollWidth <= b.clientWidth)
        && document.documentElement.scrollWidth <= innerWidth), "Mobile fit: " + n);
      const button = choices.nth(i % 5 ? answer : 1 - answer);
      if (n === 1 || n === 30) {
        await button.tap();
        if (n === 1) assert.equal(await p.evaluate(() => metric.meta), 0);
        await finish(true);
        assert.deepEqual(await p.evaluate(() => [metric.meta, history.state.engineer.tracked]), [n === 1 ? 1 : 0, true]);
        await p.waitForSelector("#exam [role=status]:not(:empty)");
        assert.equal(await p.innerText("#beach-title"), prompt);
      }
      const before = await p.evaluate(() => adRequests);
      await button.tap();
      if (n === 1 || n % 10 === 0) {
        assert.equal(await button.innerText(), "Loading…");
        await finish(false);
        breaks.push(n);
      }
      await p.waitForFunction(n => history.state?.engineer?.choices.length === n, n);
      assert.equal(await p.evaluate(() => adRequests), before + Number(breaks.includes(n)));
      if (n === 20) {
        assert.equal(await p.evaluate(() => metric.meta), 1);
        await p.reload();
      }
    }
    assert.deepEqual(breaks, [1,10,20,30,40,50]);
    assert.match(await p.innerText(".result"), /40 \/ 50/);
    assert.equal(await p.locator(".key section").count(), 10);
    assert.deepEqual(await p.locator(".scores b").allTextContents(), Array(5).fill("8/10"));
    assert.deepEqual(await p.evaluate(() => [metric.meta, anchorRequests, inlineSlots]), [0,0,0]);
    await p.reload();
    assert.match(await p.innerText(".result"), /40 \/ 50/);
    await p.click("[data-action=restart]");
    assert.equal(await p.innerText("#beach-title"), questions[0][0]);
    await p.evaluate(() => {
      const pixel = window.fbq;
      window.fbq = (...args) => {
        window.fbq = pixel;
        throw Error("Simulated blocked pixel");
      };
    });
    await choices.first().tap();
    await finish(true);
    await p.waitForSelector("#exam [role=status]:not(:empty)");
    assert.equal(await p.evaluate(() => history.state.engineer.tracked), false);
    await choices.first().tap();
    await finish(false);
    await p.waitForFunction(() => history.state?.engineer?.choices.length === 1);
    assert.deepEqual(await p.evaluate(() => [metric.meta, history.state.engineer.tracked]), [1, true]);
    for (const mode of ["no-fill","failed-start"]) {
      await go("/en/engineer?" + mode);
      if (mode === "failed-start") await p.evaluate(() => { window.failStart = true; });
      await choices.first().tap();
      await p.waitForFunction(() => document.querySelector("#question-number").textContent === "Question 2");
      assert.equal(await p.evaluate(() => metric.meta), 0);
    }
    console.log("Engineer: 50 answers, ad positions, no-fill, retries, resume, results and restart passed.");
  } else {
  const route = intelligence ? "/engineer" : "/plumber";
  await go(`${route}?utm_source=test`);
  assert(!(await p.isVisible("header")));
  const opening = ".start";
  if (intelligence) {
    for (const target of [".cover", ".cover h1", ".cover .subtitle", ".cover #note", ".cover .start"]) {
      await go(route + "?utm_source=test&delayed");
      await p.tap(target, target === ".cover" ? { position: { x: 12, y: 18 } } : {});
      await p.waitForFunction(() => !!window.releaseAd);
      await p.evaluate(() => {
        document.querySelector(".cover h1").click();
        releaseAd();
        document.querySelector(".start").click();
      });
      assert.deepEqual(await p.evaluate(() => [adRequests, metric.starts, metric.meta]), [1, 1, 1], target);
      await p.evaluate(() => closeAd());
      await p.waitForSelector(".cover");
    }
  } else await checkCard("#exam .cover");
  assert.equal(await p.innerText(".cover h1"), intelligence ? "Ready To Begin?" : "Do You Think Like A Plumber?");
  assert.equal(await p.textContent(".start"), "Start Test");
  if (intelligence) assert.equal(await p.locator(".start").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(40, 93, 221)");
  for (const failure of ["no-fill", "failed-start"]) {
    await go(`${route}?${failure}`);
    if (failure === "failed-start") await p.evaluate(() => { window.failStart = true; });
    await p.click(opening);
    await p.waitForSelector(".choices");
    assert.equal(await p.evaluate(() => metric.meta), 0);
  }
  await p.setViewportSize({ width: 375, height: 667 });
  await go(`${route}?utm_source=test&manual&delayed`);
  assert.equal(await p.textContent(".cover .subtitle"), "Quick questions · instant feedback");
  const coverBox = await p.locator(".cover").boundingBox();
  const { questions: bank, stages } = await p.evaluate(() =>
    JSON.parse(document.querySelector("#quiz-copy").textContent));
  let shown = 0;
  const finishAd = () => p.evaluate(() => { grant(); closeAd(); });
  const startQuickAd = async selector => {
    await p.click(selector);
    await p.waitForFunction(() => !!window.releaseAd);
    {
      assert.equal(await p.innerText("dialog[open] h2"), "Quick ad first..\n(Close it top right)");
      assert.equal(await p.locator("dialog[open]").evaluate(el => getComputedStyle(el).outlineStyle), "none");
      assert.equal(await p.locator("dialog[open] .ad-close-hint").evaluate(el => getComputedStyle(el).fontWeight), "700");
    }
    const before = await p.evaluate(() => metric.meta);
    if (!shown) assert.equal(before, 0);
    await p.evaluate(() => { releaseAd(); delete window.releaseAd; });
    await p.waitForFunction(() => metric.starts > metric.destroyed);
    shown++;
    assert.deepEqual(await p.evaluate(() => [metric.meta, metric.google, metric.unexpected ?? null]),
      [before + Number(shown === 1), 0, null]);
    assert(!(await p.isVisible("dialog[open]")));
  };
  assert.equal(await p.evaluate(() => adRequests), 0);
  await startQuickAd(opening);
  await p.evaluate(() => closeAd());
  await startQuickAd(opening);
  await finishAd();

  assert.equal(await p.evaluate(() => metric.meta), 1);
  for (let i = 0; i < bank.length; i++) {
    await p.waitForSelector("[data-choice]:enabled");
    const [prompt, , index] = bank[i];
    const stage = Math.floor(i / 10);
    if (plumber) assert.doesNotMatch(await p.innerText("#exam"), /\b(quiz|test)\b/i);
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
    assert(Math.abs(loadingBox.x + loadingBox.width / 2 - coverBox.x - coverBox.width / 2) < 1);
    assert(Math.abs(loadingBox.y + loadingBox.height / 2 - coverBox.y - coverBox.height / 2) < 4);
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
  assert.equal(await p.innerText(".scores small").then(s => s.toLowerCase()), intelligence ? "skill areas" : "plumbing skills");
  assert.equal(shown, 13); // Includes early-close retries.
  assert.deepEqual(await p.locator(".scores b").allTextContents(), intelligence ? Array(5).fill("16/20") : Array(10).fill("8/10"));
  assert.deepEqual(await p.evaluate(() => [adRequests, metric.meta, anchorRequests, inlineSlots]), [9,0,0,0]);
  await p.click("[data-action=restart]");
  await p.click(opening);
  await p.waitForFunction(() => !!window.releaseAd);
  await p.evaluate(() => { releaseAd(); closeAd(); });
  assert.equal(await p.evaluate(() => metric.meta), 1);
  await p.reload();
  await p.waitForSelector(".landing");
  console.log(challenge + ": ten checkpoints, answer review, retries, resume and restart passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
