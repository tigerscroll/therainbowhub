import fs from "node:fs";
import { assertShell } from "../shell/check.mjs";
import { engineerLocales } from "./engineer-locales.mjs";
import { engineerOnly, informationRoutes } from "./engineer-site.mjs";
const footerRoutes = engineerOnly ? informationRoutes : undefined;
import assert from "node:assert/strict";
const read = (p) => fs.readFileSync("out/" + p, "utf8");
const urls = new Set(
  [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  ),
);
if (!engineerOnly) {
  assert(!urls.has("/saved") && read("saved.html").includes('name="robots" content="noindex"'));
  urls.add("/saved");
}
const challenges = new Map([["/engineer", "Which way should you throw your wrench to drift back to your spaceship?"], ["/plumber", "Do You Think Like A Plumber?"]]);
for (const id of Object.keys(engineerLocales)) {
  if (id !== "en") challenges.set(`/${id}/engineer`, JSON.parse(fs.readFileSync(`hub/engineer/${id}.json`, "utf8")).questions[0][0]);
}
if (engineerOnly) {
  challenges.delete("/plumber");
  const expected = [...challenges.keys(), ...informationRoutes.map(k => "/" + k)];
  assert.deepEqual(urls, new Set(expected));
  const files = fs.readdirSync("out", {recursive:true}).filter(f => f.endsWith(".html"));
  assert.deepEqual(new Set(files), new Set(["404.html", ...expected.map(path => path.slice(1) + ".html")]));
  assert(read("_redirects").startsWith("/ /engineer 302\n"));
  for (const key of ["beach", "hotels", "stream", "events", "article", "jobs", "plumber", "tools", "examples", "guides", "topics", "saved"])
    assert(read("_redirects").split("\n").includes(`/${key} /engineer 302`), key);
  for (const line of read("_redirects").trim().split("\n")) assert(challenges.has(line.split(" ")[1]), line);
  for (const file of ["assets/art/photos", "assets/careers", "assets/tools.js", "assets/test.js", "assets/beach.js"])
    assert(!fs.existsSync("out/" + file), file);
}
const quizzes = [],
  graph = new Map();
for (const file of fs.readdirSync("out/assets").filter(file => file.endsWith(".js"))) {
  const js = read("assets/" + file);
  assert(!js.includes("archersfishing.com"), file);
  const startEvent = 'window.fbq("trackCustom", "QuizStart")';
  assert.equal(js.split(startEvent).length - 1, /^(test|beach|engineer)\./.test(file) ? 1 : 0, file);
  assert.doesNotMatch(js.replace(startEvent, ""), /trackCustom|gtag\(["']event["']/i, file);
  assert.doesNotMatch(file, /^(quiz-ads|ogury)\./);
  assert.doesNotMatch(js, /\.defineSlot\(|OutOfPageFormat\.(?!REWARDED)/, file);
}
const retired = ["intelligence", "article", "beaches", "streaming", "mobilityscooter", "hearingaids", "dentalimplants", "courses", "perfectly", "fishing", "nasa"];
const travelPaths = new Set(["/beach", "/hotels", "/events", "/stream"]);
if (!engineerOnly) {
for (const path of travelPaths) assert(urls.has(path) && !read("_redirects").includes(path + " "));
for (const prefix of ["", "de/", "fr/", "es/", "it/", "pt/"]) {
  for (const key of retired) {
    const route = prefix + key;
    assert(!urls.has("/" + route) && !fs.existsSync("out/" + route + ".html"), route);
    const quiz = key === "intelligence" || key === "nasa" || key === "fishing";
    if (quiz || !prefix) {
      const target = quiz ? "/engineer" : "/guides";
      assert(urls.has(target) && read("_redirects").split("\n").includes(`/${route} ${target} 302`), route);
    }
  }
}
for (const key of ["photos", "marry", "soulmate", "future", "apartments"]) {
  assert(!urls.has("/" + key) && !fs.existsSync("out/" + key + ".html"), key);
  assert(read("_redirects").split("\n").includes(`/${key} /guides 302`), key);
}
}
for (const url of urls) {
  const page = read(url === "/" ? "index.html" : url.slice(1) + ".html");
  assert.equal((page.match(/<h1\b/g) || []).length, 1, url);
  assert(!page.includes("/assets/footer-ad."), url);
  assert.doesNotMatch(page, /quiz-ads\.|data-bidder=|intelligence-inline|fish-next/, url);
  assert(!page.includes("mwtw.presage.io/v1/tag.js"), url);
  if (challenges.has(url)) {
    assert.match(page, /<script defer blocking="render" src="\/assets\/(?:test|engineer)\./);
  }
  assert.equal(page.includes("/assets/intelligence."), url === "/plumber", url);
  const engineering = challenges.has(url) && url !== "/plumber";
  const lang = engineering && url !== "/engineer" ? url.split("/")[1] : "en";
  assert.equal(page.includes("/assets/engineer."), engineering, url);
  assert.doesNotMatch(page, /id="beach-gate"|data-direct|adults?-only/i, url);
  assert(!page.includes("undefined") && !page.toLowerCase().includes("archersfishing"), url);
  const visible = page.replace("Engineering Test", "").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
  if (lang === "en") assert.doesNotMatch(challenges.has(url) ? visible.replace("Start Test", "") : visible, /\b(?:quiz|test)/i, url);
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
  assert.equal(page.includes('window.fbq("track", "PageView")'), !!quiz, url);
  const travel = travelPaths.has(url);
  assert.equal(page.includes("function initMetaPixel()"), !!quiz || travel, url);
  if (travel) {
    assert.equal(new Set([...page.matchAll(/<img src="(\/assets\/art\/photos\/[^"]+\.jpg)"/g)].map(m => m[1])).size, 10, url);
    assert.equal((page.match(/<figcaption>/g) || []).length, 10, url);
  }
  assert.doesNotMatch(page, /trackCustom|QuizStart|gtag\(["']event["']/i, url);
  if (quiz) {
    assert(page.includes(engineering ? 'data-engineering' : 'data-action="start"'), url);
    quizzes.push(url);
    const { questions, skills, labels } = JSON.parse(quiz[1]);
    assert.equal(JSON.parse(quiz[1]).attemptKey, url.split("/").at(-1));
    const choicesPerQuestion = engineering ? 2 : 4;
    assert.equal(questions.length, engineering ? 50 : 100);
    assert.equal(skills.length, questions.length / 10);
    assert.equal(new Set(questions.map(([prompt]) => prompt)).size, questions.length);
    {
      const { resultAds, stages } = JSON.parse(quiz[1]);
      assert.equal(resultAds, 0);
      assert.equal(stages.length, skills.length);
      assert.equal(new Set(stages).size, skills.length);
      assert.deepEqual(skills, stages);
      assert(page.includes(">" + challenges.get(url) + "</h1>"), url);
      if (engineering) {
        assert(page.includes(`<p id="beach-note">${labels.opening}</p>`));
        assert(page.includes(`<div id="question-number">${labels.number} 1</div>`));
        for (const choice of questions[0][1]) assert(page.includes("<span>" + choice + "</span>"));
        assert.equal(questions.map(q => "AB"[q[2]]).join(""), "BAABBABAABBBABAABBAAABBAABABBAABABABBABAABBAABBAAB");
        assert(!page.includes("Are You Over 18?"));
        assert(!page.includes('data-action="start"'));
      } else {
        assert.match(page, />Start Test<\/button>/);
        assert.match(page, /class="subtitle">Quick questions · instant feedback<\/p>/);
      }
      if (!engineering) assert.match(page, /There are ten rounds of ten questions\./);
      assert(questions.every(q => q[1].length === choicesPerQuestion && q[1].every(Boolean)));
      if (!engineering) for (let i = 0; i < 4; i++) assert.equal(questions.filter(q => q[2] === i).length, 25);
    }
    for (const [q, choices, index, why] of questions) {
      assert(why && q && choices[index], q);
      assert.equal(new Set(choices).size, choicesPerQuestion, q);
    }
    for (const [k, v] of Object.entries(labels))
      if (k.includes("%n")) assert(v.includes("%n"), k + " " + v);
  }
  if (url.startsWith("/jobs/") && page.includes("Job profile")) {
    const sections = [...page.matchAll(/<h2 id="([^"]+)">/g)].map(m => m[1]);
    const toc = [...page.matchAll(/<a href="#([^"]+)">/g)].map(m => m[1]);
    assert(sections.length >= 6, url);
    assert.equal(new Set(sections).size, sections.length, url);
    assert.deepEqual(toc, sections, url);
    assert(page.includes("<h2>Further reading</h2>") && page.includes("Practise: "), url);
  }
  if (url.startsWith("/examples/")) assert(page.includes("<h2>On the job</h2>"), url);
  const lesson = /^\/(guides|examples|tools)\//.test(url);
  if (lesson) assert(page.includes("<summary>Check your reasoning</summary>"), url);
  {
    assert.equal(page.includes('hreflang='), engineering, url);
    if (engineering) for (const id of Object.keys(engineerLocales)) {
      const path = id === "en" ? "/engineer" : `/${id}/engineer`;
      assert(page.includes(`hreflang="${id}" href="https://therainbowhub.com${path}"`));
      assert(page.includes(`<option lang="${id}" value="${path}"${id === lang ? " selected" : ""}>`));
    }
    assert(page.includes(`<html lang="${lang}"${lang === "ar" ? ' dir="rtl"' : ""}>`));
  }
  assertShell(page, url, {footerRoutes, singleLanguage: !engineering, locales: engineerLocales, navigationLang: "en", ads: !!quiz || travel || url.startsWith("/jobs/") || lesson || url === "/" || url.startsWith("/topics/")});
}
assertShell(read("404.html"), "404", {footerRoutes, ads:false, singleLanguage:true});
assert(!read("404.html").includes("/assets/footer-ad."));
const found = new Set([engineerOnly ? "/engineer" : "/"]);
for (const url of found) for (const link of graph.get(url)) found.add(link);
assert.deepEqual(
  [...urls].filter((u) => !found.has(u)),
  [],
);
assert.deepEqual(quizzes.sort(), [...challenges.keys()].sort());
if (!engineerOnly) assert([...urls].filter(url => url.startsWith("/jobs/")).length >= 38);
console.log("Passed: published pages, links, assets, wording, challenge banks and scoring.");
