import assert from "node:assert/strict";
import { getNurseSlideHref, isNurseRewardCheckpoint, nurseEntryRewardTotal, readNurseEntryProgress, readNurseSlide } from "../../lib/nurseSlides.ts";
import { hasNursePopup, nursePopupBootstrapScript } from "../../lib/nursePopup.ts";
import fs from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { getArticlePopupBootstrapScript, shouldShowArticlePopup } from "../gallery/galleryPopup.ts";

test("article popups accept fbclid or utm_source=google query parameters, not unrelated values or nested URL text", () => {
  for (const search of ["?fbclid=abc", "?utm_source=facebook&fbclid=abc", "?fbclid=", "?fbclid", "?utm_source=google", "?utm_medium=cpc&utm_source=google&utm_campaign=test", "?utm_source=%67oogle", "?utm_source=google&fbclid=test"])
    assert.equal(shouldShowArticlePopup(search), true, search);
  for (const search of ["", "?utm_source=facebook", "?notfbclid=abc", "?FBCLID=abc", "?redirect=%3Ffbclid%3Dabc", "?utm_campaign=fbclid", "?utm_source=", "?utm_source=googleads", "?notutm_source=google", "?utm_campaign=google", "?redirect=%3Futm_source%3Dgoogle", "?gclid=test"])
    assert.equal(shouldShowArticlePopup(search), false, search);
});

test("article bootstrap selects the entry synchronously and respects rewarded unlocks and unavailable storage", () => {
  for (const [search, savedUnlock, storageBlocked, expected] of [
    ["?fbclid=abc", null, false, "popup"],
    ["?fbclid=", null, false, "popup"],
    ["?fbclid=abc", "1", false, "intro"],
    ["?fbclid=abc", null, true, "popup"],
    ["?utm_source=google", null, false, "popup"],
    ["?utm_source=google&utm_medium=cpc", "1", false, "intro"],
    ["?utm_source=google", null, true, "popup"],
    ["?utm_source=google&fbclid=abc", null, false, "popup"],
    ["", null, false, "intro"],
    ["?utm_source=facebook", null, true, "intro"],
    ["?redirect=%3Ffbclid%3Dabc", null, false, "intro"],
    ["?redirect=%3Futm_source%3Dgoogle", null, false, "intro"],
  ] as const) {
    let entry = "";
    runInNewContext(getArticlePopupBootstrapScript("entry-key"), {
      URLSearchParams,
      document: { currentScript: { parentElement: { setAttribute(name: string, value: string) {
        assert.equal(name, "data-gallery-entry");
        entry = value;
      } } } },
      window: { location: { search }, sessionStorage: { getItem(key: string) {
        assert.equal(key, "entry-key");
        if (storageBlocked) throw new Error("Storage blocked");
        return savedUnlock;
      } } },
    });
    assert.equal(entry, expected, `${search}, saved=${savedUnlock}, blocked=${storageBlocked}`);
  }
  assert.equal(getArticlePopupBootstrapScript("</script>").includes("</script>"), false);
});

test("nude art gallery is a complete image-free 85-story experience", () => {
  const gallery = JSON.parse(fs.readFileSync("data/galleries/nude-art.json", "utf8"));
  assert.equal(gallery.items.length, 85);
  assert.equal(gallery.landing.presentation, "overlay");
  assert.equal(gallery.landing.eyebrow, "");
  assert.equal(gallery.gallery.flow, "article");
  assert.equal(gallery.gallery.continueLabel, "Continue Reading");
  assert.equal(gallery.landing.cta, "Continue");
  assert.equal(gallery.landing.ctaTone, "positive");
  assert.equal(gallery.landing.intro, "");
  assert.equal(gallery.landing.popupTitle, "Adults Only: This Nude Art Caused Controversy");
  assert.equal(gallery.landing.title, "Iconic Nude Art That Sparked Controversy");
  assert.equal(gallery.metadata.title, gallery.landing.title);
  assert.match(gallery.landing.adNote, /short ad/i);
  assert.equal(new Set(gallery.items.map(item => item.id)).size, 85);
  assert.equal(JSON.stringify(gallery).includes('"image"'), false);
});

test("perfectly timed gallery preserves every supplied section in a fast image-free flow", () => {
  const gallery = JSON.parse(fs.readFileSync("data/galleries/perfectly-timed.json", "utf8"));
  assert.equal(gallery.slug, "perfectly-timed");
  assert.equal(gallery.items.length, 57);
  assert.equal(gallery.landing.presentation, "overlay");
  assert.equal(gallery.gallery.flow, "article");
  assert.equal(gallery.gallery.continueLabel, "Continue Reading");
  assert.equal(gallery.landing.title, "Photos That Will Make You Look Twice");
  assert.equal(gallery.metadata.title, gallery.landing.title);
  assert.equal(gallery.landing.intro, "");
  assert.equal(gallery.landing.cta, "Continue");
  assert.match(gallery.landing.adNote, /short ad/i);
  assert.equal(new Set(gallery.items.map(item => item.id)).size, 57);
  assert.equal(JSON.stringify(gallery).includes('"image"'), false);
});

test("memory-test is an English article with the requested Start popup and an extra question unlock", () => {
  const gallery = JSON.parse(fs.readFileSync("data/galleries/memory-test.json", "utf8"));
  assert.equal(gallery.slug, "memory-test");
  assert.equal(gallery.locale, "en");
  assert.equal(gallery.metadata.title, "Ways To Check How Good Your Memory Is");
  assert.equal(gallery.landing.title, gallery.metadata.title);
  assert.equal(gallery.landing.popupTitle, "Most Adults Cannot Pass This Test");
  assert.equal(gallery.landing.presentation, "overlay");
  assert.equal(gallery.landing.cta, "Start");
  assert.equal(gallery.landing.ctaTone, "positive");
  assert.equal(gallery.landing.intro, "");
  assert.equal(gallery.landing.followUpQuestions.questionCount, 5);
  assert.equal(gallery.landing.followUpQuestions.questions.length, 10);
  assert.equal(gallery.landing.followUpQuestions.cta, "Start");
  assert.equal(gallery.gallery.flow, "article");
  assert.equal(gallery.gallery.continueLabel, "Continue Reading");
  assert.equal(gallery.items.length, 20);
  assert.equal(new Set(gallery.items.map(item => item.id)).size, 20);
  assert.deepEqual(gallery.items.map(item => item.number), Array.from({ length: 20 }, (_, index) => index + 1));
  assert(gallery.items.every(item => item.title.trim() && item.paragraphs.length >= 2 && item.paragraphs.every(paragraph => paragraph.trim())));
  assert.equal(JSON.stringify(gallery).includes('"image"'), false);
  assert.match(gallery.gallery.introduction[1], /not a medical assessment/);
  assert.match(gallery.items[16].paragraphs[1], /no validated pass mark/);
  assert.equal(gallery.gallery.sources.links.length, 2);
  const opening = gallery.items[0].paragraphs[0];
  const answers = gallery.items[18].paragraphs.join(" ");
  for (const word of ["ANCHOR", "CANDLE", "LEMON", "MIRROR", "RABBIT"]) {
    assert(opening.includes(word));
    assert(answers.includes(word));
  }
  assert(answers.includes([3, 8, 1, 6].reverse().join(" — ")));
  const shuffle = [4, 7, 2, 9];
  shuffle.unshift(shuffle.pop()!);
  [shuffle[1], shuffle[2]] = [shuffle[2], shuffle[1]];
  assert(answers.includes(shuffle.join(" — ")));
});

test("perfectly timed popup headlines are localized separately from the article and metadata titles", () => {
  const headlines = {
    en: "Adults Only: These Photos Aren’t What They Seem",
    ar: "للبالغين فقط: هذه الصور ليست كما تبدو",
    de: "Nur für Erwachsene: Bei diesen Fotos trügt der erste Eindruck",
    es: "Solo para adultos: estas fotos no son lo que parecen",
    fr: "Réservé aux adultes : ces photos ne sont pas ce que vous croyez",
    gr: "Μόνο για ενηλίκους: Αυτές οι φωτογραφίες δεν είναι αυτό που νομίζεις",
    it: "Solo per adulti: queste foto non sono quello che sembrano",
    nl: "Alleen voor volwassenen: deze foto's zijn niet wat ze lijken",
    pt: "Só para adultos: estas fotos não são o que parecem",
  };
  for (const [locale, headline] of Object.entries(headlines)) {
    const suffix = locale === "en" ? "" : `.${locale}`;
    const gallery = JSON.parse(fs.readFileSync(`data/galleries/perfectly-timed${suffix}.json`, "utf8"));
    assert.equal(gallery.landing.popupTitle, headline, locale);
    assert.notEqual(gallery.landing.popupTitle, gallery.landing.title, locale);
    assert.equal(gallery.metadata.title, gallery.landing.title, locale);
  }
});

for (const [locale, expectedTitle, expectedCta] of [
  ["ar", "صور ستجعلك تلقي نظرة ثانية", "متابعة"],
  ["de", "Fotos, bei denen man zweimal hinschaut", "Weiter"],
  ["gr", "Φωτογραφίες που θα σε κάνουν να κοιτάξεις δεύτερη φορά", "Συνέχεια"],
  ["es", "Fotos que te harán mirar dos veces", "Continuar"],
  ["fr", "Des photos qui vous feront y regarder à deux fois", "Continuer"],
  ["it", "Foto che ti faranno guardare due volte", "Continua"],
  ["nl", "Foto's waar je twee keer naar kijkt", "Doorgaan"],
  ["pt", "Fotos que fazem olhar duas vezes", "Continuar"],
]) test(`perfectly timed ${locale} gallery matches the complete English article structure`, () => {
  const english = JSON.parse(fs.readFileSync("data/galleries/perfectly-timed.json", "utf8"));
  const localized = JSON.parse(fs.readFileSync(`data/galleries/perfectly-timed.${locale}.json`, "utf8"));
  assert.equal(localized.locale, locale);
  assert.equal(localized.landing.title, expectedTitle);
  assert.equal(localized.metadata.title, expectedTitle);
  assert.equal(localized.landing.cta, expectedCta);
  assert.equal(localized.landing.presentation, "overlay");
  assert.equal(localized.landing.intro, "");
  assert.equal(localized.gallery.flow, "article");
  assert.equal(localized.items.length, 57);
  assert.deepEqual(localized.items.map(item => item.id), english.items.map(item => item.id));
  assert.deepEqual(localized.items.map(item => item.number), english.items.map(item => item.number));
  assert.equal(localized.items.every(item => item.title.length > 0 && item.paragraphs.length === 2 && item.paragraphs.every(Boolean)), true);
  assert.notEqual(localized.landing.title, english.landing.title);
});

test("adult-only events gallery preserves all 60 supplied sections without imagery", () => {
  const gallery = JSON.parse(fs.readFileSync("data/galleries/adult-only-events.json", "utf8"));
  assert.equal(gallery.slug, "events");
  assert.equal(gallery.items.length, 60);
  assert.equal(gallery.landing.title, "Everything You Need To Know About Adult-Only Events");
  assert.equal(gallery.landing.cta, "Start");
  assert.match(gallery.landing.adNote, /short ad/i);
  assert.equal(new Set(gallery.items.map(item => item.id)).size, 60);
  assert.equal(JSON.stringify(gallery).includes('"image"'), false);
});

const additionalAdultTravelGalleries = [
  ["adult-only-beaches", "beaches", "All You Need To Know About Adults Only Beaches", 47],
  ["adults-only-hotels", "hotels", "Adults-Only Hotels With A Wild Side: Luxury Escapes That Might Surprise You", 53],
  ["adults-only-paradise", "paradise", "Adults-Only Paradise: Inside The All-Inclusive Escapes That Aren't For Kids", 33],
  ["wild-resorts", "wild-resorts", "Adults-Only All-Inclusive Resorts Where Things Get Wild After Dark", 53],
];

for (const [fileName, slug, title, itemCount] of additionalAdultTravelGalleries) {
  test(`${slug} preserves its complete, relevant image-free source article`, () => {
    const gallery = JSON.parse(fs.readFileSync(`data/galleries/${fileName}.json`, "utf8"));
    assert.equal(gallery.slug, slug);
    assert.equal(gallery.landing.title, title);
    assert.equal(gallery.items.length, itemCount);
    assert.equal(gallery.landing.cta, slug === "wild-resorts" ? "Continue" : "Start");
    if (slug === "beaches") {
      assert.equal(gallery.gallery.flow, "rewarded-article");
      assert.deepEqual(gallery.landing.rewardedPopup, {
        title: "Adult Only Beaches", intro: "Everything that you need to know", cta: "See Now", adNote: "3 short ads to open the guide.",
      });
      assert.ok(gallery.items.every(item => item.paragraphs.length >= 2));
    }
    if (slug === "wild-resorts") {
      assert.equal(gallery.landing.presentation, "overlay");
      assert.equal(gallery.landing.popupTitle, "Adults Only: These Resorts Get Wild After Dark");
      assert.equal(gallery.landing.ctaTone, "positive");
      assert.equal(gallery.landing.intro, "");
      assert.equal(gallery.gallery.flow, "article", "use rewarded article gates instead of story interstitials");
      assert.equal(gallery.gallery.continueLabel, "Continue Reading");
    }
    assert.match(gallery.landing.adNote, /short ad/i);
    assert.equal(new Set(gallery.items.map(item => item.id)).size, itemCount);
    assert.equal(JSON.stringify(gallery).includes('"image"'), false);
  });
}

for (const [locale, popupTitle, cta, continueLabel] of [
  ["de", "Nur für Erwachsene: In diesen Resorts wird es nachts wild", "Weiter", "Weiterlesen"],
  ["fr", "Réservé aux adultes : dans ces resorts, la nuit devient folle", "Continuer", "Lire la suite"],
]) test(`wild resorts ${locale} translates the entire article while preserving its rewarded flow`, () => {
  const english = JSON.parse(fs.readFileSync("data/galleries/wild-resorts.json", "utf8"));
  const localized = JSON.parse(fs.readFileSync(`data/galleries/wild-resorts.${locale}.json`, "utf8"));
  function structure(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(structure);
    if (value !== null && typeof value === "object")
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, structure(item)]));
    return typeof value;
  }
  assert.deepEqual(structure(localized), structure(english));
  assert.equal(localized.locale, locale);
  assert.equal(localized.slug, english.slug);
  assert.equal(localized.publishedAt, english.publishedAt);
  assert.equal(localized.landing.presentation, "overlay");
  assert.equal(localized.landing.popupTitle, popupTitle);
  assert.equal(localized.landing.cta, cta);
  assert.equal(localized.landing.ctaTone, english.landing.ctaTone);
  assert.equal(localized.landing.intro, "");
  assert.equal(localized.metadata.title, localized.landing.title);
  assert.notEqual(localized.metadata.title, english.metadata.title);
  assert.notEqual(localized.metadata.description, english.metadata.description);
  assert.equal(localized.gallery.flow, "article");
  assert.equal(localized.gallery.continueLabel, continueLabel);
  for (const key of ["cardEyebrow", "cardFooter", "nextLabel", "finishLabel", "completeEyebrow", "completeTitle", "completeCopy", "restartLabel"]) {
    assert(localized.gallery[key].trim().length > 0, key);
    assert.notEqual(localized.gallery[key], english.gallery[key], key);
  }
  assert.equal(localized.items.length, 53);
  assert.deepEqual(localized.items.map(item => item.id), english.items.map(item => item.id));
  assert.deepEqual(localized.items.map(item => item.number), english.items.map(item => item.number));
  assert.equal(localized.items.reduce((sum, item) => sum + item.paragraphs.length, 0), 159);
  for (const [index, item] of localized.items.entries()) {
    assert(item.title.trim().length > 0);
    assert.notEqual(item.title, english.items[index].title, item.id);
    for (const [paragraphIndex, paragraph] of item.paragraphs.entries()) {
      assert(paragraph.trim().length > 0);
      assert.notEqual(paragraph, english.items[index].paragraphs[paragraphIndex], `${item.id} paragraph ${paragraphIndex}`);
    }
  }
  assert.notEqual(localized.gallery.introduction[0], english.gallery.introduction[0]);
});

test("nurse keeps the brief intro and one distinct paragraph and matching image per slide", () => {
  const gallery = JSON.parse(fs.readFileSync("data/galleries/hospice-nurses.json", "utf8"));
  assert.equal(gallery.slug, "nurse");
  assert.equal(gallery.landing.title, "Things That Hospice Nurses Notice Before Death");
  assert.equal(gallery.gallery.flow, "slides");
  assert.equal(gallery.landing.cta, "");
  assert.equal(gallery.landing.intro, "");
  assert.equal(gallery.landing.presentation, undefined);
  assert.equal(gallery.landing.rewardedPopup, undefined);
  assert.equal(gallery.landing.adNote, "");
  assert.equal(gallery.gallery.nextLabel, "Next Page");
  assert.equal(gallery.landing.title, gallery.metadata.title, "the landing page and metadata share the article title");
  assert.equal(gallery.items[0].title, gallery.metadata.title, "the first slide still opens with the article title");
  assert.equal(gallery.items.length, 70);
  assert.equal(new Set(gallery.items.map(item => item.id)).size, 70);
  assert.equal(new Set(gallery.items.map(item => item.paragraphs[0])).size, 70);
  for (const [index, item] of gallery.items.entries()) {
    assert.equal(item.number, index + 1);
    assert.equal(item.paragraphs.length, 1);
    if (index > 0) assert.ok(item.paragraphs[0].length > 90);
    assert.equal(item.image.src, `/images/nurse/${String(item.number).padStart(2, "0")}.webp`);
    assert.ok(item.image.alt);
    assert.equal(item.image.width, 600);
    assert.ok(item.image.height > 300);
    assert.equal(fs.readFileSync(`public${item.image.src}`).subarray(8, 12).toString(), "WEBP");
  }
  assert.equal(gallery.items[0].paragraphs[0], "What changes families may notice, and what can bring comfort.");
  assert.ok(gallery.gallery.sources.links.some(link => link.url.startsWith("https://www.nhs.uk/")));
});

test("nurse uses a disclosed rewarded Next action on the first and every fifth slide", () => {
  const template = fs.readFileSync("components/GalleryTemplate.tsx", "utf8");
  const slides = fs.readFileSync("components/gallery/SlideGallery.tsx", "utf8");
  const intelligence = fs.readFileSync("components/quiz/IntelligenceExperience.tsx", "utf8");
  const rewardedCheckpoint = fs.readFileSync("components/experience/useStrictRewardedCheckpoint.ts", "utf8");
  assert.match(template, /if \(slides\) return \([\s\S]*?<SlideGallery/);
  assert.doesNotMatch(template, /isAccessibleForFree: false/);
  assert.match(slides, /requestNurseReward\(controller\.signal\)/);
  assert.doesNotMatch(slides, /useStrictRewardedCheckpoint|useRewardedGate/);
  assert.match(intelligence, /useStrictRewardedCheckpoint/);
  assert.match(slides, /onClick=\{watchAndContinue\}/);
  assert.match(slides, /Short ad first, then continue\./);
  assert.match(rewardedCheckpoint, /useRewardedGate\(\{ attempts: 1, requireClose: true, onAdStarted \}\)/);
  assert.match(rewardedCheckpoint, /retryOnClose: false/);
  assert.match(rewardedCheckpoint, /onUnavailable: \(\) => \{ unavailable = true; \}/);
  assert.doesNotMatch(slides, /Continue without ad|Restart without ad/);
  assert.match(slides, /window\.history\.pushState/);
  assert.doesNotMatch(slides, /mountQuizInterstitial|location\.reload/);
  assert.deepEqual(Array.from({length:70}, (_, i) => i + 1).filter(i => isNurseRewardCheckpoint(i, 70)),
    [1,5,10,15,20,25,30,35,40,45,50,55,60,65,70]);
  assert.equal(readNurseSlide(new URL("https://example.test/nurse?story=41"), "/nurse", 70), 41);
  assert.equal(readNurseSlide(new URL("https://example.test/nurse/slide/4"), "/nurse", 70), 4);
  assert.equal(readNurseSlide(new URL("https://example.test/nurse/slide/71"), "/nurse", 70), null);
  assert.equal(getNurseSlideHref("/nurse", 2, "?story=13&fbclid=abc&utm_source=test"),
    "/nurse/slide/2?fbclid=abc&utm_source=test");
});

test("Nurse requires three entry rewards and restores partial progress only for the same URL", () => {
  assert.equal(nurseEntryRewardTotal, 3);
  assert.equal(readNurseEntryProgress("2:/nurse", "/nurse"), 2);
  const entry = getNurseSlideHref("/nurse", 1, "?utm_source=meta&fbclid=demo");
  assert.equal(readNurseEntryProgress(`1:${entry}`, entry), 1);
  assert.equal(readNurseEntryProgress(`2:${entry}`, entry), 2);
  assert.equal(readNurseEntryProgress(`3:${entry}`, entry), 0);
  assert.equal(readNurseEntryProgress(`2:${entry}`, "/nurse?utm_source=meta&fbclid=other"), 0);
});

test("lifehacks has 12 distinct tips and the same campaign rule before and after hydration", () => {
  const gallery = JSON.parse(fs.readFileSync("data/galleries/lifehacks.json", "utf8"));
  assert.equal(gallery.slug, "lifehacks");
  assert.equal(gallery.locale, "en");
  assert.equal(gallery.gallery.flow, "rewarded-article");
  assert.equal(gallery.landing.rewardedPopup.title, "Life Hacks That Stretch The Boundaries");
  assert.equal(gallery.landing.title, gallery.landing.rewardedPopup.title);
  assert.equal(gallery.metadata.title, gallery.landing.title);
  assert.equal(gallery.landing.rewardedPopup.cta, "See Now");
  assert.equal(gallery.items.length, 13);
  assert.equal(new Set(gallery.items.map((item: {id: string}) => item.id)).size, 13);
  for (const [pathname, search, active] of [
    ["/lifehacks", "", false],
    ["/lifehacks", "?fbclid=test", false],
    ["/lifehacks", "?utm_source=meta", false],
    ["/lifehacks", "?fbclid=test&utm_source=meta", true],
    ["/lifehacks/", "?fbclid&utm", true],
    ["/other", "?fbclid&utm", false],
  ] as const) {
    let firstPaint = false;
    runInNewContext(nursePopupBootstrapScript, {
      URLSearchParams,
      location: {pathname, search},
      document: {documentElement: {setAttribute() {firstPaint = true;}}},
    });
    assert.equal(firstPaint, active);
    assert.equal(hasNursePopup(search, pathname), active);
  }
});

test("rewarded articles retain their single-page campaign popup", () => {
  const template = fs.readFileSync("components/GalleryTemplate.tsx", "utf8");
  const article = fs.readFileSync("components/gallery/RewardedGalleryArticle.tsx", "utf8");
  const optIn = fs.readFileSync("components/gallery/RewardedArticleContinue.tsx", "utf8");
  assert.match(template, /if \(rewardedArticle\) return \([\s\S]*?<RewardedGalleryArticle/);
  assert.doesNotMatch(template, /isAccessibleForFree: false/);
  assert.doesNotMatch(article, /use client|useState|hidden|inert/);
  assert.match(article, /<RewardedArticleContinue[\s\S]*item\.paragraphs\.map/);
  assert.match(optIn, /useRewardedGate\(\{ attempts: 1, requireClose: true, onAdStarted: inFollowUp \? undefined : trackLandingAd \}\)/);
  assert.match(optIn, /runGate\(\(\) => \{\s+if \(Challenge\) setChallengeStarted\(true\)/);
  assert.match(optIn, /inert=\{popupActive\} data-gallery-body/);
  assert.match(article, /followUp=\{gallery\.slug === "photo" \? "photo" : undefined\}/);
  assert.equal(optIn.match(/runGate\(\(/g)?.length, 1);
  assert.match(optIn, /data-google-interstitial="false"/);
  assert.doesNotMatch(optIn, /mountQuizInterstitial|pushState|location\.reload/);
});

test("gallery uses rewarded article gates and keeps interstitials out of article flow", () => {
  const source = fs.readFileSync("components/gallery/GalleryExperience.tsx", "utf8");
  assert.match(source, /useRewardedGate\(\{ attempts: 3 \}\)/);
  assert.doesNotMatch(source, /preload:\s*true/);
  assert.match(source, /mountQuizInterstitial\(siteConfig\.displayAdUnitPath\)/);
  assert.match(source, /phase !== "landing" && !articleFlow/);
  assert.match(source, /data-google-interstitial="true"/);
  assert.match(source, /data-google-interstitial="false"/);
  assert.match(source, /function continueArticle\(\)/);
  assert.match(source, /window\.sessionStorage\.setItem\(articleUnlockKey, "1"\)/);
  assert.match(source, /busyLabel=\{loadingLabel\}/);
  assert.match(source, /signalSpaNavigation\(\)/);
  assert.match(source, /item\.image/);
  assert.match(source, /gallery\.landing\.presentation === "overlay"/);
  assert.match(source, /gallery-article__overlay-scrim/);
  assert.match(source, /document\.body\.style\.overflow = "hidden"/);
  assert.match(source, /data-google-interstitial="true"/);
  assert.match(source, /gallery-article__introduction/);
  assert.match(source, /gallery-article__article-sections/);
});
