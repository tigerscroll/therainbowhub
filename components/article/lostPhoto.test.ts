import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { hasNursePopup, nursePopupBootstrapScript } from "../../lib/nursePopup.ts";

const gallery = JSON.parse(readFileSync("data/galleries/photo.json", "utf8"));
const title = "Bring Back Your Old Memories In One Click";

test("photo uses a rewarded guide with eight walkthroughs and official support links", () => {
  assert.equal(gallery.slug, "photo");
  assert.equal(gallery.locale, "en");
  assert.equal(gallery.metadata.title, title);
  assert.equal(gallery.landing.title, title);
  assert.equal(gallery.landing.cta, "");
  assert.equal(gallery.landing.followUpQuestions, undefined);
  assert.deepEqual(gallery.landing.rewardedPopup, {
    title: "Bring Back Old Photos In One Click",
    intro: "Get ready to see what you looked like.",
    cta: "See Now",
    adNote: "Two short ads to open the photo recovery guide.",
  });
  assert.equal(gallery.gallery.flow, "rewarded-article");
  assert.equal(gallery.items.filter((item: {steps?: unknown[]}) => item.steps?.length).length, 8);
  assert.equal(gallery.gallery.sources.visible, true);
  assert.match(gallery.items[0].paragraphs[0], /another copy before you pay for a scan/);
  assert.match(gallery.items.find((item: {id: string}) => item.id === "photo-recovery").paragraphs[0], /can’t guarantee results/);
});

test("photo’s popup requires fbclid and a UTM query key before and after hydration", () => {
  for (const [pathname, search, expected] of [
    ["/photo", "?fbclid&utm", true],
    ["/photo/", "?utm_source=facebook&fbclid=demo", true],
    ["/photo", "?fbclid=demo", false],
    ["/photo", "?utm_source=facebook", false],
    ["/photo", "?fbclid=utm_source", false],
    ["/photos", "?fbclid&utm", false],
  ] as const) {
    let active = false;
    runInNewContext(nursePopupBootstrapScript, {
      URLSearchParams,
      location: { pathname, search },
      document: { documentElement: { setAttribute() { active = true; } } },
    });
    assert.equal(active, expected, pathname + search);
    if (pathname !== "/photos") assert.equal(hasNursePopup(search, pathname), expected, pathname + search);
  }
});
