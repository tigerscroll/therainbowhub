import fs from "node:fs";
import { assertShell } from "../shell/check.mjs";
import assert from "node:assert/strict";
const read = (p) => fs.readFileSync("out/" + p, "utf8");
const urls = new Set(
  [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  ),
);
const quizzes = [],
  graph = new Map();
for (const file of fs.readdirSync("out/assets").filter(file => file.endsWith(".js"))) {
  const js = read("assets/" + file);
  if (file.startsWith("fishing-ads.")) {
    assert.doesNotMatch(js, /OutOfPageFormat\.(?!BOTTOM_ANCHOR)/, file);
  } else {
    assert.doesNotMatch(js, /\/22677279144\/display|\.defineSlot\(|OutOfPageFormat\.(?!REWARDED)/, file);
  }
}
const campaignGuides = ["/beaches", "/events", "/hotels", "/streaming", "/mobilityscooter", "/hearingaids", "/dentalimplants", "/courses", "/perfectly"];
for (const key of ["photos", "marry", "soulmate", "future", "apartments"]) {
  assert(!urls.has("/" + key) && !fs.existsSync("out/" + key + ".html"), key);
  assert(read("_redirects").split("\n").includes(`/${key} /guides 302`), key);
}
for (const url of urls) {
  const page = read(url === "/" ? "index.html" : url.slice(1) + ".html");
  assert.equal((page.match(/<h1>/g) || []).length, 1, url);
  assert(!page.includes("/assets/footer-ad."), url);
  assert.equal(page.includes("/assets/fishing-ads."), url.endsWith("/fishing"), url);
  assert.equal(page.includes("/assets/nasa."), url.endsWith("/nasa"), url);
  assert.equal(page.includes("/assets/portal."), url === "/article", url);
  const campaignGuide = campaignGuides.includes(url);
  if (url === "/article") {
    assert(page.includes('data-guide="article" data-ads="2"') && page.includes("<h2>Content Is Ready</h2>"));
    assert(page.includes("Watch two short ads to unlock all five articles."));
    assert(page.includes('<h2 id="loading">Loading content...</h2>'));
    assert.deepEqual(Array.from(page.matchAll(/class="entry" data-item="[^"]+" href="([^"]+)"/g), m => m[1]),
      campaignGuides.filter(key => !["/courses", "/dentalimplants", "/mobilityscooter", "/hearingaids"].includes(key)));
  }
  if (campaignGuide) {
    assert(!page.includes('hreflang=') && page.includes('id="beach-guide"'));
    assert(page.includes(`data-guide="${url.slice(1)}" data-ads="1"`));
    assert.match(page, /<div class="lead">\s*<h1>.*?<\/h1>\s*<p>.*?<\/p>\s*<\/div>\s*<div id="guide-rest">\s*<\w/, url);
    assert.equal(page.includes('id="beach-question"'), ["/beaches", "/events", "/hotels", "/streaming"].includes(url));
    assert(!page.includes("{{"));
  }
  assert(!page.includes("undefined") && !page.replace('document.referrer.startsWith("https://archersfishing.com/")', "").includes("archersfishing"), url);
  if (url === "/perfectly") {
    const photos = [...page.matchAll(/<figure class="field">([\s\S]*?)<\/figure>/g)];
    assert.equal(photos.length, 50);
    const sources = new Set();
    for (const [i, [, photo]] of photos.entries()) {
      assert(photo.includes(`<span>${String(i + 1).padStart(2, "0")}.</span>`));
      assert(photo.includes(i === 0 ? 'loading="eager"' : 'loading="lazy"'));
      assert.match(photo, /alt="[^"]+"/);
      assert.match(photo, /href="https:\/\/commons.wikimedia.org\/wiki\/File:/);
      assert.match(photo, /creativecommons.org\/(licenses|publicdomain)\/|Public domain/);
      const small = photo.match(/srcset="([^ ]+) 680w/)[1];
      sources.add(small);
      assert(fs.existsSync("out" + small), small);
    }
    assert.equal(sources.size, photos.length);
  }
  const links = new Set();
  for (const [, href] of page.matchAll(/(?:href|src|value)="(\/[^"]*)"/g)) {
    if (href.startsWith("/assets/")) assert(fs.existsSync("out" + href), href);
    else {
      assert(urls.has(href), url + " missing " + href);
      links.add(href);
    }
  }
  graph.set(url, links);
  const quiz = page.match(/id="quiz-copy">(.+?)<\/script>/);
  assert.equal(page.includes('window.fbq("trackCustom", "QuizStart")'), !!quiz || campaignGuide || url === "/article", url);
  if (quiz) {
    const fishing = url.endsWith("/fishing");
    const nasa = url.endsWith("/nasa");
    if (nasa) {
      assert(page.includes('data-action="start"') && page.includes('href="#exam"'), url);
      assert(page.includes("NASA"), url);
      const guide = page.match(/<article id="about"[^>]*>([\s\S]*?)<\/article>/)?.[1];
      assert(guide && guide.includes("Perseverance") && guide.includes("Jezero"), url);
      assert.equal(guide.match(/<h3>/g)?.length, 9, url);
      assert.equal(guide.match(/href="https:\/\/(?:www|science)\.nasa\.gov\//g)?.length, 5, url);
      if (url === "/nasa") assert(page.includes("<h1>NASA Entrance Exam</h1>"));
    } else if (!fishing) quizzes.push(url);
    else {
      assert(page.includes("data-direct") && !page.includes('data-action="start"'), url);
      assert.equal(page.match(/data-choice="/g)?.length, 4, url);
      assert.equal(page.match(/<i(?: class="current")?><\/i>/g)?.length, 10, url);
    }
    const { questions, skills, labels } = JSON.parse(quiz[1]);
    assert.equal(questions.length, 10);
    assert.equal(skills.length, 5);
    assert.equal(new Set(questions.map((q) => q[0])).size, 10);
    assert.deepEqual(
      questions.map((q) => q[2]),
      nasa ? [1, 3, 0, 2, 0, 2, 3, 1, 2, 1] :
        fishing ? [2, 0, 3, 1, 1, 3, 0, 2, 1, 3] : [2, 0, 3, 1, 0, 2, 1, 3, 1, 2],
    );
    for (const [q, choices, index, why] of questions) {
      assert(why && q && choices[index], q);
      assert.equal(new Set(choices).size, 4, q);
    }
    for (const [k, v] of Object.entries(labels))
      if (k.includes("%n")) assert(v.includes("%n"), k + " " + v);
  } else assert(!page.includes('window.fbq("track", "PageView")'), url);
  assertShell(page, url, { singleLanguage: campaignGuide || url === "/article" });
}
assertShell(read("404.html"), "404");
assert(!read("404.html").includes("/assets/footer-ad."));
for (const guide of campaignGuides)
  assert.deepEqual([...urls].filter(u => u.endsWith(guide)), [guide]);
const found = new Set(["/"]);
for (const url of found) for (const link of graph.get(url)) found.add(link);
assert.deepEqual(
  [...urls].filter((u) => !found.has(u)),
  [],
);
assert.deepEqual(quizzes, [
  "/intelligence",
  "/de/intelligence",
  "/fr/intelligence",
  "/es/intelligence",
  "/it/intelligence",
  "/pt/intelligence",
]);
assert.deepEqual([...urls].filter(path => path.endsWith("/fishing")), quizzes.map(path => path.replace("intelligence", "fishing")));
assert.deepEqual([...urls].filter(path => path.endsWith("/nasa")), quizzes.map(path => path.replace("intelligence", "nasa")));
console.log(
  "Passed: internal links, assets, reachability, quiz content and scoring in all six languages.",
);
