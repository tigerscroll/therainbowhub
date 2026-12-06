import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { nursePopupBootstrapScript } from "../../lib/nursePopup.ts";

const gallery = JSON.parse(readFileSync("data/galleries/dentalimplants.json", "utf8"));

test("dental implants is a single English guide with four country walkthroughs and one rewarded entry", () => {
  assert.equal(gallery.slug, "dentalimplants");
  assert.equal(gallery.locale, "en");
  assert.equal(gallery.landing.title, "Your Guide To Free Dental Implants");
  assert.equal(gallery.metadata.title, gallery.landing.title);
  assert.equal(gallery.gallery.flow, "rewarded-article");
  assert.equal(gallery.landing.cta, "");
  assert.equal(gallery.landing.followUpQuestions, undefined);
  assert.deepEqual(gallery.landing.rewardedPopup, {
    title: "Free Dental Implants",
    intro: "Learn how to apply for free dental implants.",
    cta: "Start Now",
    adNote: "Short ad first, then start.",
  });
  assert.match(gallery.items[0].paragraphs[0], /no general free dental implant scheme/);
  assert.equal(gallery.gallery.sources.visible, true);
  for (const market of ["United Kingdom", "Australia", "Canada", "United States"]) {
    const item = gallery.items.find((entry: {title: string}) => entry.title.startsWith(market + ":"));
    assert(item?.steps.length >= 5, market);
    assert(gallery.gallery.sources.links.some((link: {title: string}) => link.title.startsWith(market + ":")), market);
  }
});

test("dental implants first-paint popup requires the canonical route plus fbclid and utm", () => {
  for (const [pathname, search, showPopup] of [
    ["/dentalimplants", "?fbclid&utm", true],
    ["/dentalimplants/", "?fbclid=test&utm_source=facebook", true],
    ["/dentalimplants", "?fbclid", false],
    ["/dentalimplants", "?utm_source=google", false],
    ["/dentalimplants", "?source=fbclid", false],
    ["/dentalimplents", "?fbclid=test&utm", false],
    ["/dental", "?fbclid=test&utm", false],
  ] as const) {
    let active = false;
    runInNewContext(nursePopupBootstrapScript, {
      URLSearchParams,
      location: { pathname, search },
      document: { documentElement: { setAttribute() { active = true; } } },
    });
    assert.equal(active, showPopup, pathname + search);
  }
});
