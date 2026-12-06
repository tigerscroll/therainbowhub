import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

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
