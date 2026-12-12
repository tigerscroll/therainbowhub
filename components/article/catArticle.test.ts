import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { hasNursePopup, nursePopupBootstrapScript } from "../../lib/nursePopup.ts";

const cat = JSON.parse(readFileSync("data/galleries/cat.json", "utf8"));
const title = "The Real Reason Why A Cat Bites You";

test("cat is a detailed English guide with the same opening as photo and no questionnaire", () => {
  assert.equal(cat.slug, "cat");
  assert.equal(cat.locale, "en");
  assert.equal(cat.metadata.title, title);
  assert.equal(cat.landing.title, title);
  assert.equal(cat.landing.rewardedPopup.title, "Why Your Cat Really Bites You");
  assert.equal(cat.landing.rewardedPopup.intro, "Your cat may be trying to tell you something.");
  assert.equal(cat.landing.rewardedPopup.cta, "See Why");
  assert.equal(cat.landing.rewardedPopup.adNote, "3 short ads to open the guide.");
  assert.equal(cat.landing.ctaOptions, undefined);
  assert.equal(cat.landing.followUpQuestions, undefined);
  assert.equal(cat.gallery.flow, "rewarded-article");
  assert.equal(cat.items.length, 13);
  const ids = cat.items.map((item: {id: string}) => item.id);
  assert.equal(new Set(ids).size, 13);
  for (const topic of ["first-aid", "petting", "body-language", "play", "fear", "redirected", "pain", "plan"]) {
    assert.ok(ids.includes("cat-" + topic));
  }
  assert.equal(cat.gallery.sources.visible, true);
  const links = cat.gallery.sources.links.map((item: {url: string}) => item.url);
  assert.ok(links.includes("https://www.nhs.uk/conditions/animal-and-human-bites/"));
  assert.ok(links.includes("https://www.cdc.gov/healthy-pets/about/cats.html"));
});

test("cat campaign gate requires both fbclid and a UTM key at first paint and after hydration", () => {
  for (const [pathname, search, active] of [
    ["/cat", "", false],
    ["/cat", "?fbclid=abc", false],
    ["/cat", "?utm_source=meta", false],
    ["/cat", "?fbclid&utm", true],
    ["/cat/", "?utm_source=meta&fbclid=abc", true],
    ["/cats", "?fbclid&utm", false],
  ] as const) {
    let firstPaint = false;
    runInNewContext(nursePopupBootstrapScript, {
      URLSearchParams,
      location: {pathname, search},
      document: {documentElement: {setAttribute() {firstPaint = true;}}},
    });
    assert.equal(firstPaint, active, pathname + search);
    assert.equal(hasNursePopup(search, pathname), active, pathname + search);
  }
});
