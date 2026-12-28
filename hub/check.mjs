import fs from "node:fs";
import { assertShell } from "../shell/check.mjs";
import assert from "node:assert/strict";
const read = (p) => fs.readFileSync("out/" + p, "utf8");
const urls = new Set(
  [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  ),
);
assert(!urls.has("/saved") && read("saved.html").includes('name="robots" content="noindex"'));
urls.add("/saved");
const quizzes = [],
  graph = new Map();
for (const file of fs.readdirSync("out/assets").filter(file => file.endsWith(".js"))) {
  const js = read("assets/" + file);
  assert(!js.includes("archersfishing.com"), file);
  assert.doesNotMatch(file, /^(quiz-ads|ogury)\./);
  assert.doesNotMatch(js, /\.defineSlot\(|OutOfPageFormat\.(?!REWARDED)/, file);
}
const retired = ["article", "beaches", "events", "hotels", "streaming", "mobilityscooter", "hearingaids", "dentalimplants", "courses", "perfectly", "fishing", "nasa"];
for (const prefix of ["", "de/", "fr/", "es/", "it/", "pt/"]) {
  for (const key of retired) {
    const route = prefix + key;
    assert(!urls.has("/" + route) && !fs.existsSync("out/" + route + ".html"), route);
    const quiz = key === "nasa" || key === "fishing";
    if (quiz || !prefix) {
      const target = quiz ? "/" + prefix + "intelligence" : "/guides";
      assert(urls.has(target) && read("_redirects").split("\n").includes(`/${route} ${target} 302`), route);
    }
  }
}
for (const key of ["photos", "marry", "soulmate", "future", "apartments"]) {
  assert(!urls.has("/" + key) && !fs.existsSync("out/" + key + ".html"), key);
  assert(read("_redirects").split("\n").includes(`/${key} /guides 302`), key);
}
for (const url of urls) {
  const page = read(url === "/" ? "index.html" : url.slice(1) + ".html");
  assert.equal((page.match(/<h1>/g) || []).length, 1, url);
  assert(!page.includes("/assets/footer-ad."), url);
  assert.doesNotMatch(page, /quiz-ads\.|data-bidder=|intelligence-inline|fish-next/, url);
  assert.equal(page.split("mwtw.presage.io/v1/tag.js").length - 1, 1, url);
  assert(page.includes('</footer><!-- publisher tags --><script type="text/javascript" data-ccid="CC-EF4723FCDA85" src="https://mwtw.presage.io/v1/tag.js"></script><!-- /publisher tags --></body>'), url);
  if (url === "/intelligence") {
    assert.match(page, /<script defer blocking="render" src="\/assets\/test\./);
  }
  assert.equal(page.includes("/assets/intelligence."), url.endsWith("/intelligence"), url);
  assert.doesNotMatch(page, /id="beach-gate"|data-direct|adults?-only/i, url);
  assert(!page.includes("undefined") && !page.toLowerCase().includes("archersfishing"), url);
  const links = new Set();
  for (const [, href] of page.matchAll(/(?:href|src|value)="(\/[^"]*)"/g)) {
    if (href.startsWith("/assets/")) assert(fs.existsSync("out" + href), href);
    else {
      const direct = read("_redirects").split("\n").find(rule => rule.startsWith(href + " "))?.split(" ")[1];
      const target = direct || href;
      assert(urls.has(target), url + " missing " + href);
      links.add(target);
    }
  }
  graph.set(url, links);
  const quiz = page.match(/id="quiz-copy">(.+?)<\/script>/);
  assert.equal(page.includes('window.fbq("trackCustom", "QuizStart")'), !!quiz, url);
  if (quiz) {
    assert(page.includes('data-action="start"') && page.includes('href="#exam"'), url);
    quizzes.push(url);
    const { questions, skills, labels } = JSON.parse(quiz[1]);
    const extended = url === "/intelligence";
    assert.equal(questions.length, extended ? 100 : 10);
    assert.equal(skills.length, 5);
    assert.equal(new Set(questions.map(([prompt]) => prompt)).size, questions.length);
    if (extended) {
      const { resultAds, stages } = JSON.parse(quiz[1]);
      assert.equal(resultAds, 0); // Checkpoint 10 already unlocks results.
      assert.equal(stages.length, 10);
      assert.equal(new Set(stages).size, 10);
      assert.match(page, /class="subtitle">Quick questions · instant feedback<\/p>/);
      assert.match(page, /There are ten rounds of ten questions\./);
      assert(questions.every(q => q[1].length === 4 && q[1].every(Boolean)));
      for (let i = 0; i < 4; i++) assert.equal(questions.filter(q => q[2] === i).length, 25);
    } else assert.deepEqual(
      questions.map((q) => q[2]),
      [2, 0, 3, 1, 0, 2, 1, 3, 1, 2],
    );
    for (const [q, choices, index, why] of questions) {
      assert(why && q && choices[index], q);
      assert.equal(new Set(choices).size, 4, q);
    }
    for (const [k, v] of Object.entries(labels))
      if (k.includes("%n")) assert(v.includes("%n"), k + " " + v);
  } else assert(!page.includes('window.fbq("track", "PageView")'), url);
  const lesson = /^\/(guides|examples|tools)\//.test(url);
  if (lesson) assert(page.includes("<summary>Check your reasoning</summary>"), url);
  if (!quiz) {
    assert.equal(page.includes('hreflang='), false, url);
    assert.match(page, /<html lang="en">/, url);
  }
  assertShell(page, url, {singleLanguage: !quiz, ads: !!quiz || lesson || url === "/" || url.startsWith("/topics/")});
}
assertShell(read("404.html"), "404", {ads:false, singleLanguage:true});
assert(!read("404.html").includes("/assets/footer-ad."));
assert(!read("404.html").includes("mwtw.presage.io"));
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
console.log(
  "Passed: English library, internal links, assets, reachability, quiz content and scoring across quiz languages.",
);
