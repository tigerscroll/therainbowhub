import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { answerPopupQuestion, createPopupQuestionProgress, getCurrentPopupQuestion, isArticlePopupQuestions } from "../gallery/popupQuestions.ts";

const english = JSON.parse(fs.readFileSync("data/galleries/mobilityscooter.json", "utf8"));
const [german, french] = ["de", "fr"].map(locale => JSON.parse(fs.readFileSync(`data/galleries/mobilityscooter.${locale}.json`, "utf8")));

test("English mobilityscooter uses the one-reward article and covers all four markets", () => {
  assert.equal(english.gallery.flow, "rewarded-article");
  assert.equal(english.landing.followUpQuestions, undefined);
  assert.equal(english.landing.cta, "");
  assert.equal(english.landing.title, "Your Guide To A Free Mobility Scooter");
  assert.equal(english.metadata.title, english.landing.title);
  assert.deepEqual(english.landing.rewardedPopup, {
    title: "Free Mobility Scooter",
    intro: "Learn how to apply for a free mobility scooter.",
    cta: "Start Now",
    adNote: "Short ad first, then start.",
    singleLineDescription: true,
  });
  assert.match(english.items[0].paragraphs[0], /There’s no single free scooter scheme/);
  assert.equal(english.gallery.sources.visible, true);
  for (const market of ["United Kingdom", "Australia", "Canada", "United States"]) {
    const country = english.items.find((item: {title: string}) => item.title.startsWith(market + ":"));
    assert(country?.steps.length >= 5, market + " has its own step-by-step walkthrough");
    assert(english.gallery.sources.links.some((link: {title: string}) => link.title.startsWith(market + ":")));
  }
  assert(english.items.slice(1).every((item: {steps: {title: string; text: string}[]}) =>
    item.steps.every(step => step.title.trim() && step.text.trim())));
});

test("German and French mobilityscooter editions retain matching content structure and funding figures", () => {
  compare(german, french);
});

function compare(source: unknown, translated: unknown, path = ""): void {
  assert.equal(typeof translated, typeof source, path);
  if (Array.isArray(source)) {
    assert(Array.isArray(translated), path);
    assert.equal(translated.length, source.length, path);
    source.forEach((value, index) => compare(value, translated[index], `${path}/${index}`));
  } else if (source && typeof source === "object") {
    assert(translated && typeof translated === "object", path);
    assert.deepEqual(Object.keys(translated).sort(), Object.keys(source).sort(), path);
    for (const [key, value] of Object.entries(source)) compare(value, (translated as Record<string, unknown>)[key], `${path}/${key}`);
  } else if (typeof source === "string") {
    assert.equal(typeof translated, "string");
    const localized = translated as string;
    if (/\/(id|slug|publishedAt|flow|presentation|ctaTone)$/.test(path) || path.includes("/requiredQuestionIds/") || source.startsWith("https://") || !source) {
      assert.equal(localized, source, path);
    } else if (path !== "/locale") {
      assert(localized.trim(), path);
      // An age-range label may legitimately be language-independent.
      if (!/^[\d–\s]+$/.test(source)) assert.notEqual(localized, source, `untranslated visible copy: ${path}`);
      assert.deepEqual(localized.match(/\{\w+\}/g)?.sort() ?? [], source.match(/\{\w+\}/g)?.sort() ?? [], path);
      assert.deepEqual(localized.match(/\d+/g) ?? [], source.match(/\d+/g) ?? [], `numeric facts: ${path}`);
    }
  } else {
    assert.equal(translated, source, path);
  }
}

for (const [locale, translated] of [["de", german], ["fr", french]]) {
  test(`mobilityscooter ${locale}: localized legacy route remains registered`, () => {
    assert.equal(translated.locale, locale);
    assert.equal(translated.items.length, 16);
    assert.equal(translated.metadata.title, translated.landing.title);
    assert.equal(translated.gallery.flow, "article");
    assert(isArticlePopupQuestions(translated.landing.followUpQuestions));
    const registry = fs.readFileSync("lib/galleries.ts", "utf8");
    const name = locale === "de" ? "mobilityScooterDe" : "mobilityScooterFr";
    assert(registry.includes(`import ${name} from "@/data/galleries/mobilityscooter.${locale}.json";`));
    assert(registry.match(/const galleryManifests = \[([\s\S]*?)\]\.map/)?.[1].includes(name));
  });

  test(`mobilityscooter ${locale}: all 27 answer paths preserve question order and the same rewarded unlock`, () => {
    const config = translated.landing.followUpQuestions;
    for (let combination = 0; combination < 27; combination++) {
      let progress = createPopupQuestionProgress(config);
      for (let index = 0; index < 3; index++) {
        const question = getCurrentPopupQuestion(config, progress)!;
        assert.equal(question.id, ["age-range", "gender", "content-interest"][index]);
        assert.deepEqual(question.choices.map(choice => choice.id), [
          ["under-18", "18-64", "65-plus"], ["woman", "man", "skip"], ["fun", "cheeky", "serious"],
        ][index]);
        progress = answerPopupQuestion(config, progress, question.id, question.choices[Math.floor(combination / 3 ** index) % 3].id);
      }
      assert.equal(getCurrentPopupQuestion(config, progress), undefined);
      assert.equal(config.requireReward, true);
      assert.equal(config.unlockArticle, undefined, "existing post-popup article gate is unchanged");
    }
  });
}
