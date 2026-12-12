import assert from "node:assert/strict";
import {chromium, webkit} from "playwright-core";

const origin = process.env.SCOOTER_TEST_ORIGIN ?? "http://127.0.0.1:3220";
const landing = "/mobilityscooter";
const campaign = "?utm_source=demo&utm_campaign=scooter&fbclid=do-not-forward";
const guide = "/mobilityscooter/guide?utm_source=demo&utm_campaign=scooter";
const browser = process.argv.includes("--webkit") ? await webkit.launch() : await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const page = await browser.newPage({viewport: {width: 390, height: 750}, isMobile: true, hasTouch: true});
const fails = [];
page.on("pageerror", error => fails.push(error.message));
await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
await page.addInitScript(() => {
  const listeners = new Map();
  let rewarded;
  const trace = [];
  const emit = (name, slot = rewarded, detail) => {
    for (const callback of listeners.get(name) ?? []) callback({slot, ...detail});
  };
  const service = {
    addEventListener(name, callback) { listeners.set(name, [...listeners.get(name) ?? [], callback]); },
    removeEventListener(name, callback) { listeners.set(name, (listeners.get(name) ?? []).filter(fn => fn !== callback)); },
    refresh([slot]) {
      trace.push(["refresh", slot.format]);
      if (slot.format !== "REWARDED") return;
      rewarded = slot;
      queueMicrotask(() => window.scooterAds.noFill
        ? emit("slotRenderEnded", slot, {isEmpty: true})
        : emit("rewardedSlotReady", slot, {makeRewardedVisible() {
          trace.push(["show", slot.format, Boolean(document.querySelector("dialog[open]"))]);
          return true;
        }}));
    },
  };
  window.scooterAds = {trace, emit, noFill: false};
  window.googletag = {
    cmd: {push: run => run()},
    enums: {OutOfPageFormat: {REWARDED: "REWARDED", INTERSTITIAL: "INTERSTITIAL"}},
    pubads: () => service,
    getConfig: () => ({disableInitialLoad: true}),
    defineOutOfPageSlot(path, format) {
      trace.push(["define", format, path]);
      return {path, format, addService() { return this; }};
    },
    display(slot) { trace.push(["display", slot.format]); },
    destroySlots([slot]) { trace.push(["destroy", slot.format]); return true; },
  };
});

try {
  const trace = () => page.evaluate(() => window.scooterAds.trace);
  const start = page.getByRole("link", {name: "See Funding Options", exact: true});
  await page.goto(origin + landing + "?fbclid=only");
  await page.locator('[data-scooter-stage="landing"]').waitFor();
  assert.ok(await start.isVisible());
  assert.equal(await start.getAttribute("href"), "/mobilityscooter/guide");
  assert.deepEqual(await trace(), []);

  await page.goto(origin + landing + campaign);
  const modal = page.getByRole("dialog", {name: "Mobility scooter options"});
  await modal.getByRole("heading", {name: "When do you want your mobility scooter?"}).waitFor();
  assert.deepEqual(await modal.getByRole("button").allTextContents(), ["Now", "Later", "Unsure"]);
  await modal.getByRole("button", {name: "Now", exact: true}).click();
  await modal.getByText("Do you currently have a mobility scooter?").waitFor();
  await modal.getByRole("button", {name: "Yes", exact: true}).click();
  await modal.getByRole("heading", {name: "Loading your options..."}).waitFor();
  await modal.getByRole("heading", {name: "Your options are ready"}).waitFor();
  assert.deepEqual(await trace(), [], "no ad preload or request before opt-in");

  const watch = modal.getByRole("button", {name: "See My Options"});
  await page.evaluate(() => { window.scooterAds.noFill = true; });
  await watch.click();
  await modal.getByText(/No ad is available/).waitFor();
  await page.evaluate(() => { window.scooterAds.noFill = false; });
  await watch.click();
  await page.waitForFunction(() => window.scooterAds.trace.some(entry => entry[0] === "show"));
  assert.deepEqual((await trace()).at(-1), ["show", "REWARDED", false], "GPT is above the closed native dialog");
  await page.evaluate(() => window.scooterAds.emit("rewardedSlotClosed"));
  await modal.getByText(/closed before a reward/).waitFor();
  assert.ok(!(await trace()).some(entry => entry[1] === "INTERSTITIAL"));
  await watch.click();
  await page.waitForFunction(() => window.scooterAds.trace.filter(entry => entry[0] === "show").length === 2);
  await page.evaluate(() => window.scooterAds.emit("rewardedSlotGranted"));
  assert.equal(await page.locator("[data-scooter-checklist]").count(), 0);
  assert.ok(!(await trace()).some(entry => entry[1] === "INTERSTITIAL"));
  await page.evaluate(() => window.scooterAds.emit("rewardedSlotClosed"));
  await page.locator("[data-scooter-checklist]").getByText(/repairs or replacement/).waitFor();
  await page.waitForFunction(() => window.scooterAds.trace.some(entry => entry[0] === "refresh" && entry[1] === "INTERSTITIAL"));
  assert.deepEqual((await trace()).slice(-4), [
    ["destroy", "REWARDED"], ["define", "INTERSTITIAL", "/22677279144/display"],
    ["display", "INTERSTITIAL"], ["refresh", "INTERSTITIAL"],
  ]);
  assert.equal(new URL(page.url()).pathname, landing);
  assert.equal(await start.getAttribute("href"), guide);
  assert.equal(await start.getAttribute("data-google-interstitial"), "true");
  await start.click();
  await page.waitForURL(origin + guide);
  await page.locator("[data-mobility-scooter-guide]").getByRole("heading", {name: "Mobility Scooter Funding Guide"}).waitFor();
  assert.ok(await page.getByRole("heading", {name: /United States: Check Medicare/}).isVisible());
  assert.deepEqual(await trace(), [], "no second full-page ad on the guide document");
  assert.deepEqual(fails, []);
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(origin + landing + "?utm");
  await modal.getByRole("button", {name: "Later"}).click();
  await modal.getByRole("button", {name: "No", exact: true}).click();
  await modal.getByRole("button", {name: "Continue without ad"}).click();
  assert.equal(await start.getAttribute("data-google-interstitial"), "false");
  assert.deepEqual(await trace(), [], "declining stays ad-free");
  const firstPaint = await browser.newPage({viewport: {width: 320, height: 650}});
  await firstPaint.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === origin && route.request().resourceType() !== "script" ? route.continue() : route.abort();
  });
  await firstPaint.goto(origin + landing + "?utm");
  assert.equal(await firstPaint.locator("html").getAttribute("data-scooter-entry"), "");
  assert.ok(await firstPaint.getByText("When do you want your mobility scooter?", {exact: true}).isVisible());
  assert.ok(await firstPaint.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await firstPaint.close();
  console.log("Scooter entry, no-fill and early closes, grant-and-close, UTM, interstitial ordering, and full guide passed.");
} finally {
  await browser.close();
}
