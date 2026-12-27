import { createShell, shellAssets, versionedAsset, languages, localized } from "../shell/index.mjs";
import fs from "node:fs";
import { publisherInfo } from "../shell/publisher.mjs";
import path from "node:path";

const read = (file) => fs.readFileSync("hub/" + file, "utf8").trim();
const rows = (name) =>
  read(name + ".txt")
    .split("\n")
    .map((line) => line.split("|"));
const frame = createShell({
  name: "The Rainbow Hub",
  logo: "/assets/art/logo.svg",
  quiz: ["/intelligence", "Intelligence test"],
  navigation: [["/topics", "Topics"], ["/guides", "Guides"], ["/examples", "Examples"], ["/tools", "Tools"]],
  extra: [["/saved", "Saved"]],
  information: [["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]],
  description: "Practise reasoning in everyday situations. Work through a puzzle, compare two prices or learn how to remember what you read. Each guide gives you something to try.",
});
const topics = [
  "logic",
  "numbers",
  "memory",
  "world",
  "spatial",
  "reading",
  "work",
  "everyday",
];
function scene(i, kind = "scene") {
  const source = "/assets/art/photos/" + topics[i];
  return `<img class="${kind}" alt="" width="1120" height="630" src="${source}.webp" srcset="${source}-sm.webp 560w, ${source}.webp 1120w" sizes="${kind === "feature" ? "(max-width:740px) 90vw, 700px" : kind === "thumb" ? "160px" : "(max-width:740px) 94vw, 400px"}" decoding="async" loading="${kind === "feature" ? "eager" : "lazy"}">`;
}
const origin = "https://therainbowhub.com";
const routes = [];
const stage = fs.mkdtempSync(".hub-build-");
function write(file, content) {
  const output = path.join(stage, file);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, content);
}
const asset = name => versionedAsset(write, "assets/" + name, fs.readFileSync("hub/" + name));
const stylesheets = shellAssets(write, {ads: true}) + `<link rel="stylesheet" href="${asset("hub.css")}">`;
for (const asset of [
  "reward.js",
  "tools.js",
  "art/brain.webp",
  "art/logo.svg",
  "art/photos",
])
  fs.cpSync("hub/" + asset, stage + "/assets/" + asset, { recursive: true });
write("ads.txt", read("ads.txt") + "\n");
// Redirect retired paths even where the old HTML remains in a shared cache.
write(
  "_redirects",
  [
    ...["harvard", "oxford", "cambridge", "memory", "years-left"].map(key => `/${key} /intelligence 302\n`),
    ...["photos", "marry", "soulmate", "future", "apartments"].map(key => `/${key} /guides 302\n`),
    ...["article", "beaches", "events", "hotels", "streaming", "mobilityscooter", "hearingaids",
      "dentalimplants", "courses", "perfectly"].map(key => `/${key} /guides 302\n`),
    ...Object.keys(languages).flatMap(lang => ["/nasa", "/fishing"].map(path =>
      `${localized(lang, path)} ${localized(lang, "/intelligence")} 302\n`)),
  ].join(""),
);
write(
  "_headers",
  "/*\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n",
);
const [quiz, ...questions] = rows("questions");
// Rows are grouped by skill: prompt | answer | three alternatives | explanation.
// Each skill has two themed rounds. Indices 0 and 1 refer to its original
// questions; 2–39 follow the corresponding section in intelligence.txt.
const tests = [
  ["Number trails", "Codes & cycles",
    [2,0,7,8,10,11,14,19,24,31], [1,3,5,9,13,20,27,30,32,37]],
  ["Detective logic", "Puzzle lab",
    [0,1,4,6,15,17,18,22,36,37], [2,5,12,19,23,25,29,31,34,39]],
  ["Word links", "Close reading",
    [0,2,3,4,9,11,15,19,29,38], [1,7,13,22,24,30,32,35,37,39]],
  ["Mental maps", "Shape builder",
    [0,4,8,9,12,16,21,26,34,39], [1,5,6,7,10,15,20,27,30,35]],
  ["Everyday maths", "Number showdown",
    [0,1,2,9,10,18,21,27,28,39], [3,8,11,15,16,19,23,32,35,38]],
];
function extendedTest(original) {
  const groups = read("intelligence.txt").split(/^# .+$/m).slice(1);
  // Use each answer position exactly 25 times, with a stable order on reload.
  const positions = Array.from({length: 100}, (_, i) => i % 4);
  let seed = 173;
  for (let i = positions.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  const bank = groups.map((group, skill) => [
    ...original.slice(skill * 2, skill * 2 + 2),
    ...group.trim().split("\n").map(row => {
      const [prompt, answer, b, c, d, why] = row.split("|");
      return [prompt, [answer, b, c, d], 0, why];
    }),
  ]);
  return [2, 3].flatMap(round => tests.flatMap((test, skill) =>
    test[round].map(index => {
      const [prompt, options, correct, why] = bank[skill][index];
      const position = positions.pop();
      const choices = options.filter((_, i) => i !== correct);
      choices.splice(position, 0, options[correct]);
      return [prompt, choices, position, why];
    })));
}
// Guide title | related examples | one original follow-up per language.
const notes = new Map(rows("lesson-notes").map(([title, names, ...copy]) => {
  if (copy.length !== Object.keys(languages).length || copy.some(s => !s)) throw Error(title);
  return [title, { examples: names.split(";"), copy }];
}));
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
const pixel = `<script>${read("meta.js")}</script>`;
const head = read("head.html").replace("/assets/test.js", asset("test.js"));
const intelligenceStyle = `<link rel="stylesheet" href="${asset("intelligence.css")}">`;
const resumeHead = `<script>if (history.state?.intelligence?.version === 2) {
  history.scrollRestoration = "manual";
  document.fonts?.load("900 24px Fraunces").catch(() => {});
  document.documentElement.classList.add("resuming");
}</script>` + head.replace('<script defer src=', '<script defer blocking="render" src=');

const actionKeys = [...read("test.js").matchAll(/\bt\("([^"]+)"/g)].map(
  (m) => m[1],
);
for (const lang of Object.keys(languages)) {
  const data = lang === "en" ? {} : JSON.parse(read("lang/" + lang + ".json"));
  const translate = (s) => {
    if (lang !== "en" && /[a-z]{2}/i.test(s) && !data[s])
      throw Error(lang + " needs " + s);
    return (data[s] ?? s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  };
  const [ui, names, descriptions, info, about, policy, tools] = rows(
    "copy",
  ).map((r) => r.map(translate));
  const [, title, intro, ...skills] = quiz.map((v, i) =>
    i ? translate(v) : v,
  );
  const extended = lang === "en";
  const description = extended ? "Test your reasoning with patterns, logic puzzles, word challenges, spatial problems and mental maths." : intro;
  const href = (key, l = lang) =>
    (l === "en" ? "" : "/" + l) + (key ? "/" + key : "") || "/";
  const link = (key, s, cls = "") =>
    `<a class="${cls}" href="${href(key)}">${s}</a>`;
  const next = (key, s) => link(key, s + " →", "more");
  const cta = (big = false) =>
    link(
      "intelligence",
      ui[big ? 6 : 5] + " <span>→</span>",
      big ? "btn big" : "btn yellow small",
    );
  const legal = ["about", "contact", "privacy", "terms"];
  function page(key, name, desc, html, mode = "") {
    const url = href(key);
    const isQuiz = mode === "quiz";
    const scripts = isQuiz ? intelligenceStyle + (extended ? resumeHead : head)
      : '<script defer src="/assets/tools.js"></script>';
    if (key !== "404") routes.push(url);
    const body = frame({
      lang, path: key === "404" ? "/404.html" : "/" + key, content: html, mode,
      translate: s => lang === "en" ? s : data[s],
    });
    const alt = Object.keys(languages)
      .map(
        (l) =>
          `<link rel="alternate" hreflang="${l}" href="${origin + href(key, l)}">`,
      )
      .join("");
    write(
      url === "/" ? "index.html" : url.slice(1) + ".html",
      `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name} | The Rainbow Hub</title>
<meta name="description" content="${desc}"><link rel="canonical" href="${origin + url}">${alt}
<link rel="icon" href="/assets/art/logo.svg">${stylesheets}
${isQuiz ? pixel : ""}${scripts}</head>
${body}</body></html>`,
    );
  }
  const lead = (name, desc, tag = "") =>
    `<div class="lead">${tag ? `<span class="label">${tag}</span>` : ""}<h1>${name}</h1><p>${desc}</p></div>`;
  const section = (name, more = "") =>
    `<div class="row heading"><h2>${name}</h2>${more ? next(more, ui[10]) : ""}</div>`;
  const article = (s) => `<article class="panel reading">${s}</article>`;
  const save = (key) =>
    `<button class="bookmark" data-key="${key}" data-save="${ui[27]}" data-remove="${ui[30]}" aria-pressed="false">${ui[27]}</button>`;
  const promo = `<section class="mini panel"><h2>${title}</h2>${cta()}</section>`;
  const topic = (i) => "topics/" + topics[i];
  const cards = (indices) =>
    `<div class="grid">${indices.map((i) => link(topic(i), scene(i) + `<div class="pad"><h3>${names[i]} →</h3><p>${descriptions[i]}</p></div>`, "panel profile")).join("")}</div>`;
  const entries = (items, photos = false) =>
    `<div class="list panel">${items.map(({ key, i, name, desc }) => `<a class="entry" data-item="${key}" href="${href(key)}">${photos ? scene(i, "thumb") : ""}<div>${i != null ? `<span class="label">${names[i]}</span>` : ""}<h3>${name}</h3>${desc ? `<p>${desc}</p>` : ""}</div><b>→</b></a>`).join("")}</div>`;
  const guides = [
    ...rows("guides"),
    ...rows("studies"),
    ...rows("extended"),
  ].map(([category, ...parts]) => {
    const [name, desc, ...content] = parts.map(translate);
    const note = notes.get(parts[0]);
    return {
      related: note.examples,
      check: note.copy[Object.keys(languages).indexOf(lang)],
      i: topics.indexOf(category.slice(1)),
      name,
      desc,
      content,
      key: "guides/" + slug(parts[0]),
    };
  });
  const examples = [];
  let current;
  for (const row of rows("challenges")) {
    if (row[0].startsWith("#")) {
      current = topics.indexOf(row[0].slice(1));
      continue;
    }
    const [name, ...content] = row.map(translate);
    examples.push({
      i: current,
      id: row[0],
      key: "examples/" + slug(row[0]),
      name,
      content,
    });
  }
  const byExample = new Map(examples.map(e => [e.id, e]));
  function practice(item) {
    const { content, i, name, key } = item;
    const [prompt, answer, why] = content.slice(-3);
    const choices = content.length === 7
      ? "<ul>" + content.slice(0, 4).map(s => `<li>${s}</li>`).join("") + "</ul>" : "";
    return `<section class="practice"><h3>${name}</h3>
      ${i === 2 ? `<p>${info[4]}</p><div class="tip">${content[0]}</div><details class="recall"><summary>${info[5]}</summary>` : ""}
      <p>${prompt}</p>${choices}
      <details><summary>${ui[22]}</summary><p><strong>${answer}</strong></p><p>${why}</p>${next(key, ui[17])}</details>
      ${i === 2 ? "</details>" : ""}</section>`;
  }
  const utilities = [
    "percentage",
    "unit-price",
    "study-planner",
    "reading-time",
    "map-distance",
    "weighted-mean",
    "timer",
    "flashcards",
  ].map((id, j) => {
    const start = [0, 4, 9, 15, 20, 25, 31, 36][j];
    return {
      key: "tools/" + id,
      name: tools[start],
      desc: tools[start + 1],
      start,
      id,
    };
  });

  const heading = title.replace(/(\S+\s+\S+)$/, "<em>$1</em>");
  const hero = `<section class="hero panel"><div class="intro"><span class="sticker"><span>★</span>${ui[8]}</span><h1>${heading}</h1><p>${description}</p>${cta(true)}</div><img src="/assets/art/brain.webp" fetchpriority="high" alt=""></section>`;
  const all = topics.map((_, i) => i);
  const toolsGrid = (list) =>
    `<div class="grid">${list.map(({ key, name, desc }) => link(key, `<h3>${name}</h3><p>${desc}</p><strong class="more">${tools[46]} →</strong>`, "tool panel pad")).join("")}</div>`;
  page(
    "",
    ui[9],
    description,
    hero +
      section(ui[11], "topics") +
      cards([0, 2, 3]) +
      section(ui[12], "guides") +
      entries([guides[4], guides[19], guides[15]], true) +
      section(ui[35], "tools") +
      toolsGrid([utilities[6], utilities[2], utilities[7]]),
    "home",
  );
  page("topics", ui[0], info[0], lead(ui[0], info[0]) + cards(all) + promo);
  for (const i of all) {
    const subset = (items) => items.filter((x) => x.i === i);
    const lessons = subset(guides),
      cases = subset(examples);
    const topicLead = `<section class="panel topic">${scene(i)}${lead(names[i], descriptions[i], ui[0])}</section>`;
    page(
      topic(i),
      names[i],
      descriptions[i],
      topicLead +
        section(ui[1], "guides") +
        entries(lessons) +
        section(ui[16], "examples") +
        entries(cases) +
        promo,
    );
    const bar = (key) =>
      `<div class="row">${link(topic(i), "← " + names[i])}${save(key)}</div>`;
    lessons.forEach(({ key, name, desc, content, related, check }, j) => {
      const [method, example, task] = content;
      page(
        key,
        name,
        desc,
        article(
          bar(key) +
            lead(name, desc) +
            scene(i, "feature") +
            `<h2>${ui[18]}</h2><p>${method}</p><h2>${ui[19]}</h2><p>${example}</p>
             <aside><h3>${ui[20]}</h3><p>${task}</p></aside><p>${check}</p>
             <h2>${ui[16]}</h2>${related.map(id => practice(byExample.get(id))).join("")}
             <h2>${ui[31]}</h2>${next(lessons[(j + 1) % lessons.length].key, lessons[(j + 1) % lessons.length].name)}`,
        ),
      );
    });
    cases.forEach(({ key, id, name, content }, j) => {
      const [prompt, answer, why] = content.slice(-3);
      const clue =
        i === 2
          ? `<p>${info[4]}</p><div class="tip">${content[0]}</div><details class="recall"><summary>${info[5]}</summary>`
          : "";
      const comparisons =
        content.length === 7
          ? `<ul>${content
              .slice(0, 4)
              .map((choice) => `<li>${choice}</li>`)
              .join("")}</ul>`
          : "";
      const method = [...lessons, ...guides].find(g => g.related.includes(id));
      const again = byExample.get(method.related.find(other => other !== id));
      page(
        key,
        name,
        prompt,
        article(
          bar(key) +
            lead(name, "", ui[17]) +
            scene(i, "feature") +
            clue +
            `<p class="problem">${prompt}</p>${comparisons}
      <details${i === 2 ? "" : " open"}><summary>${info[8]}</summary><h2>${answer}</h2><p>${why}</p></details>${i === 2 ? "</details>" : ""}
      <h2>${ui[18]}</h2><p>${method.content[0]}</p>${next(method.key, method.name)}
      <h2>${ui[20]}</h2>${practice(again)}
      <p>${next(cases[(j + 1) % cases.length].key, ui[23])}</p>`,
        ),
      );
    });
  }
  for (const [key, label, desc, items] of [
    ["guides", ui[1], info[1], guides],
    ["examples", ui[16], info[2], examples],
    ["saved", ui[28], ui[29], [...guides, ...examples]],
  ]) {
    const filter =
      key === "saved"
        ? '<div id="saved"></div>'
        : `<div class="filters"><input type="search" id="filter" placeholder="${ui[25]}" aria-label="${ui[25]}"><select id="topic" aria-label="${ui[0]}"><option value="">${ui[32]}</option>${names.map((n) => `<option>${n}</option>`).join("")}</select></div><p id="empty" hidden>${ui[26]}</p>`;
    page(key, label, desc, lead(label, desc) + filter + entries(items));
  }
  page("tools", ui[35], info[3], lead(ui[35], info[3]) + toolsGrid(utilities));
  utilities.forEach(({ key, name, desc, start, id }, j) => {
    const defaults = [
      [80, 100],
      [12, 5],
      [60, 10, 2],
      [900, 180],
      [20, 2.25],
      [80, 90, 40],
      [15],
    ][j];
    const inputs = defaults
      ?.map(
        (v, index) =>
          `<label>${j === 6 ? tools[19] : tools[start + 2 + index]}<input required type="number" value="${v}" step="${(j === 2 && index === 2) || j === 6 ? 1 : "any"}" min="0"></label>`,
      )
      .join("");
    const body =
      j === 7
        ? `<label>${tools[45]}<textarea rows="6" placeholder="2 + 3 | 5"></textarea></label><button>${tools[38]}</button>`
        : inputs +
          (j === 6
            ? `<button>${tools[33]}</button> <button type="button">${tools[35]}</button>`
            : "");
    page(
      key,
      name,
      desc,
      article(
        link("tools", "← " + ui[35]) +
          lead(name, desc) +
          `<form id="utility" data-id="${id}">${body}</form><output class="tip" aria-live="polite"></output><script type="application/json" id="labels">${JSON.stringify(tools)}</script>`,
      ),
    );
  });
  const paper = questions.map(([, prompt, a, b, c, d, index, why]) => [
    translate(prompt),
    [a, b, c, d].map(translate),
    Number(index),
    translate(why),
  ]);
  const labels = Object.fromEntries(actionKeys.map((k) => [k, translate(k)]));
  const guide = extended ? read("intelligence-guide.html") : [3, 5, 7, 10]
    .map(i => `<h3>${about[i]}</h3><p>${about[i + 1]}</p>`).join("");
  const copy = JSON.stringify({
    skills, questions: extended ? extendedTest(paper) : paper, labels,
    stages: extended ? [0, 1].flatMap(round => tests.map(test => test[round])) : undefined,
    resultAds: extended ? 0 : 1, reviewAd: false,
  }).replaceAll("<", "\\u003c");
  page(
    "intelligence", title, description,
    `<script type="application/json" id="quiz-copy">${copy}</script><section id="exam" class="landing"><div class="card cover"><h1>${translate("Ready To Begin?")}</h1><p class="subtitle">${extended ? "Quick questions · instant feedback" : about[1]}</p><button class="primary start" data-action="start" aria-describedby="note">${ui[6]}</button><p id="note">${about[2]}</p></div></section><noscript>${about[9]}</noscript>
 <div class="wrap"><article id="about" class="panel reading"><h2>${about[0]}</h2><p>${description}</p>${guide}${next("guides", ui[1])}</article></div><dialog><div class="loader"></div><h2></h2></dialog>`,
    "quiz",
  );
  legal.forEach((k, i) => {
    const parts = [[7, 8], [9], [10], [12, 13]][i];
    const {ads, rewards} = publisherInfo(lang);
    const quizTerms = `<h3>${title}</h3>${rewards}`;
    page(
      k,
      policy[i],
      policy[parts[0]],
      article(
        lead(policy[i], "") +
          parts.map((n) => `<p>${policy[n]}</p>`).join("") +
          (k === "privacy" ? `<h2>${ui[28]}</h2><p>${extended ? "Saved pages stay in this browser under rainbow-bookmarks. To remove one, open Saved and select Remove. The English intelligence test keeps your choices in the current tab’s history so you can continue through page reloads. Restarting clears the attempt. A fresh link starts a new attempt." : translate("Your saved pages stay in this browser under the key rainbow-bookmarks. They do not sync between devices. To remove one, open it from Saved and select Remove. Reloading the quiz clears the current attempt.")}</p>${next("saved", ui[4])}
            <h2>Google · Assertive Yield · Meta</h2>${ads}
            ${lang === "en" ? "<p>When the opening rewarded ad starts on the quiz, we use Meta Pixel to report a QuizStart event. This records the ad start, not completion of the ad or a quiz.</p>" : ""}
            <h2>${policy[1]}</h2><p>${translate("Cloudflare processes web requests to deliver the site. If you email us, we receive your address and the details you send so we can reply. Do not include passwords or other sensitive information.")}</p>` : k === "terms" ? quizTerms : "") +
          (k === "about" ? `<p>${translate("The cover and guide images are AI-generated illustrations. They are not photographs of real events. To check a solution, compare each step with the question and report any missing assumptions.")}</p>` : "") +
          (k === "about" ? `<h2>${about[0]}</h2><p>${description}</p>${rewards}${next("intelligence", ui[5])}<h2>${policy[1]}</h2>` : "") +
          (k === "contact" ? `<h2>${policy[2]}</h2><p>${policy[10]}</p>${next("privacy", policy[2])}<h2>${policy[1]}</h2>` : "") +
          (i === 1
            ? '<a href="mailto:contact@therainbowhub.com">contact@therainbowhub.com</a>'
            : link("contact", policy[1])),
      ),
    );
  });
  if (lang === "en")
    page(
      "404",
      policy[4],
      policy[6],
      article(lead(policy[4], policy[6]) + link("", policy[5])),
    );
}
if (new Set(routes).size !== routes.length) throw Error("Duplicate URLs");
write(
  "sitemap.xml",
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((u) => `<url><loc>${origin + u}</loc></url>`).join("")}</urlset>`,
);
write(
  "robots.txt",
  `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`,
);
write(".hub-export", "The Rainbow Hub");
const previous = stage + "-previous";
if (fs.existsSync("out")) {
  if (
    fs.lstatSync("out").isSymbolicLink() ||
    fs.readFileSync("out/.hub-export", "utf8") !== "The Rainbow Hub"
  )
    throw Error("Not a Hub export");
  fs.renameSync("out", previous);
}
try {
  fs.renameSync(stage, "out");
} catch (err) {
  if (fs.existsSync(previous)) fs.renameSync(previous, "out");
  throw err;
}
if (fs.existsSync(previous)) fs.rmSync(previous, { recursive: true, maxRetries: 3 });
console.log(`${routes.length} pages across ${Object.keys(languages).length} languages.`);
