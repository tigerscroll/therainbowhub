import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { hasNursePopup, nursePopupBootstrapScript } from "../../lib/nursePopup.ts";

const gallery = JSON.parse(readFileSync("data/galleries/hearingaids.json", "utf8"));

test("hearing aids uses the one-reward article and has step-by-step coverage for all four markets", () => {
  assert.equal(gallery.slug, "hearingaids");
  assert.equal(gallery.locale, "en");
  assert.equal(gallery.metadata.title, gallery.landing.title);
  assert.equal(gallery.gallery.flow, "rewarded-article");
  assert.equal(gallery.landing.cta, "");
  assert.equal(gallery.landing.followUpQuestions, undefined);
  assert.deepEqual(gallery.landing.rewardedPopup, {
    title: "Free Hearing Aids",
    intro: "Learn how to apply for free hearing aids.",
    cta: "Start Now",
    adNote: "Short ad first, then start.",
  });
  assert.equal(gallery.gallery.sources.visible, true);
  for (const country of ["United Kingdom", "Australia", "Canada", "United States"]) {
    const section = gallery.items.find((item: { title: string }) => item.title.startsWith(country + ":"));
    assert(section?.steps.length >= 5, country);
    assert(gallery.gallery.sources.links.some((link: { title: string }) => link.title.startsWith(country + ":")), country);
  }
  assert.match(gallery.items[0].paragraphs[0], /suddenly dropped .* seek urgent medical care/);
});

test("the hearing aids popup requires fbclid and a real utm or utm_* key on first paint and after hydration", () => {
  for (const [pathname, search, expected] of [
    ["/hearingaids", "?fbclid&utm", true],
    ["/hearingaids/", "?utm_source=facebook&fbclid=example", true],
    ["/hearingaids", "?fbclid=example&utm_campaign", true],
    ["/hearingaids", "?fbclid=example", false],
    ["/hearingaids", "?utm=example", false],
    ["/hearingaids", "?utm_source=facebook", false],
    ["/hearingaids", "?fbclid=utm_source", false],
    ["/hearingaids", "?fbclid=example&not_utm_source=facebook", false],
    ["/hearingaids", "?source=fbclid&utm_source=facebook", false],
    ["/nurse", "?fbclid", false],
    ["/nurse", "?fbclid&utm", false],
    ["/mobilityscooter", "?fbclid", false],
    ["/mobilityscooter/", "?utm_medium=social&fbclid=123", true],
    ["/dentalimplants", "?fbclid", false],
    ["/dentalimplants", "?fbclid&utm", true],
    ["/intelligence", "?fbclid", false],
    ["/intelligence", "?utm&fbclid", true],
  ] as const) {
    let bootstrapped = false;
    runInNewContext(nursePopupBootstrapScript, {
      URLSearchParams,
      location: { pathname, search },
      document: { documentElement: { setAttribute() { bootstrapped = true; } } },
    });
    assert.equal(bootstrapped, expected, pathname + search + " at first paint");
    assert.equal(hasNursePopup(search, pathname), expected, pathname + search + " after hydration");
  }
});
