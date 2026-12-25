import { createShell, shellAssets, versionedAsset, languages } from "../shell/index.mjs";
import fs from "node:fs";
import { publisherInfo } from "../shell/publisher.mjs";
import { nasaGuide } from "./nasa-guide.mjs";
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
  "art/perfectly",
])
  fs.cpSync("hub/" + asset, stage + "/assets/" + asset, { recursive: true });
write("ads.txt", read("ads.txt") + "\n");
// Redirect retired paths even where the old HTML remains in a shared cache.
write(
  "_redirects",
  [
    ...["harvard", "oxford", "cambridge", "memory", "years-left"].map(key => `/${key} /intelligence 302\n`),
    ...["photos", "marry", "soulmate", "future", "apartments"].map(key => `/${key} /guides 302\n`),
  ].join(""),
);
write(
  "_headers",
  "/*\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n",
);
const [quiz, ...questions] = rows("questions");
const fishing = JSON.parse(read("fishing.json"));
const spaceQuiz = JSON.parse(read("nasa.json"));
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
const fishingHead = head + `<script defer src="${asset("fishing-ads.js")}"></script>`;
const nasaHead = `<link rel="stylesheet" href="${asset("nasa.css")}">` + head;
const gateTemplate = read("guide-gate.html");
const questionTemplate = read("guide-question.html");
const campaignGuides = [
  {
    key: "beaches", name: "Adults-Only Beaches", loading: "Loading...",
    pollSubject: "Beaches", theme: "red",
    desc: "Compare 10 beach destinations and their access rules.",
    title: "Adults-Only Beaches: 10 Destinations Compared",
    description: "From private islands to beach clubs, compare ten popular escapes for adults and find out which beaches actually have an age limit.",
  },
  {
    key: "events", name: "Adults-Only Events",
    pollSubject: "Events", theme: "red",
    desc: "Compare 10 adults-only events, from museum sleepovers to festival weekends.",
    title: "Adults-Only Events: 10 Unusual Nights and Days Out",
    description: "Discover ten adults-only events around the world, what happens at each one, who can attend and what to check before buying tickets.",
  },
  {
    key: "hotels", name: "Adults-Only Hotels",
    pollSubject: "Hotels", theme: "red",
    desc: "Compare 10 stays, from a clifftop spa to a hotel overlooking a concert stage.",
    title: "Adults-Only Hotels: 10 Stays and Their Age Rules",
    description: "Compare ten adults-only hotels around the world. Check the minimum age, what the room rate covers and which stays suit quiet breaks or big nights out.",
  },
  {
    key: "streaming", name: "Adults-Only Streaming", theme: "red",
    pollPrompt: "Have You Seen These Adults-Only Shows?",
    desc: "Pick a series for tonight, from dark comedies to crime thrillers and slow-burning mysteries.",
    title: "Adults-Only Streaming: 10 Series to Watch Tonight",
    description: "Find a series for your mood with ten spoiler-free picks for adults, viewing tips and direct links to Netflix, Apple TV and Prime Video.",
  },
  {
    key: "mobilityscooter", name: "Free Mobility Scooter", theme: "blue",
    desc: "Find local funding, donated scooters and free loans, and check what you would pay.",
    title: "How to Get a Free Mobility Scooter: A Step-by-Step Guide",
    description: "Find out where to ask about a free mobility scooter, how to apply for funding, and how to compare grants, donated equipment and loans in your area.",
  },
  {
    key: "hearingaids", name: "Free Hearing Aids", theme: "blue",
    desc: "Find funded hearing aids and check the costs of tests, fitting, batteries and repairs.",
    title: "How to Get Free Hearing Aids: A Step-by-Step Guide",
    description: "Learn where to apply for free hearing aids, how to find an approved hearing clinic and what to ask about fitting, follow-up care and repairs.",
  },
  {
    key: "dentalimplants", name: "Free Dental Implants", theme: "blue",
    desc: "Check eligibility for implant funding and find out whether the final teeth are included.",
    title: "How to Get Free Dental Implants: A Step-by-Step Guide",
    description: "Find out when dental implants may be fully funded, where to ask for a referral and how to compare itemised quotes and lower-cost alternatives.",
  },
  {
    key: "courses", name: "Fully Funded Courses", theme: "blue",
    desc: "Compare paid apprenticeships, tuition-free courses and scholarships across 20 career paths.",
    title: "Fully Funded Courses: 20 Career Paths and How to Apply",
    description: "Explore funding for paramedic, chef, social work, teaching, dentistry and pilot training, plus 14 other fields. Check eligibility, costs and how to apply.",
  },
  {
    key: "perfectly", name: "Perfectly Timed Photos", theme: "red",
    desc: "Catch 50 split-second mishaps, from a roller derby pile-up to a runaway wedding cake.",
    title: "Perfectly Timed Photos",
    description: "See 50 perfectly timed photos of funny fails, sporting mishaps and near misses, from a downhill cheese race to a spectacular surfing wipeout.",
  },
];
const directory = {
  key: "article", name: "Content Is Ready", theme: "red", loading: "Loading content...",
  twoAds: true, notice: "Watch two short ads to continue.",
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>',
  title: "Your Articles", description: "Explore adults-only beaches, events, hotels and streaming picks, plus 50 perfectly timed photos.",
};
const galleryGuides = campaignGuides.filter(({ key }) =>
  !["mobilityscooter", "hearingaids", "dentalimplants", "courses"].includes(key));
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
  const [, title, description, ...skills] = quiz.map((v, i) =>
    i ? translate(v) : v,
  );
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
    const url = href(key),
      isQuiz = mode === "quiz", campaignGuide = key === directory.key ? directory : campaignGuides.find(guide => guide.key === key);
    const scripts = campaignGuide
      ? `<link rel="stylesheet" href="${asset("beaches.css")}">${campaignGuide === directory ? `<link rel="stylesheet" href="${asset("portal.css")}">` : ""}
<script>
  const hasUtm = /utm/i.test(location.search);
  if (hasUtm) document.documentElement.classList.add("has-utm");
  const beachPoll = ${campaignGuide.pollSubject || campaignGuide.pollPrompt ? 'new URLSearchParams(location.search).get("flow") === "2"' : "false"};
  ${campaignGuide === directory ? "" : "if (beachPoll || hasUtm) "}document.documentElement.classList.add("quiz-campaign");
  if (beachPoll) document.documentElement.classList.add("beach-poll");
  ${campaignGuide === directory || galleryGuides.includes(campaignGuide) ? `try {
    if (sessionStorage.getItem("hub:article:v1") === "${directory.twoAds ? 2 : 1}") document.documentElement.classList.add("portal-open");
  } catch {}` : ""}
</script>
<script type="module">if (document.documentElement.matches(".quiz-campaign, .portal-open")) import("${asset("beaches.js")}");</script>`
      : key === "fishing" ? fishingHead : key === "nasa" ? nasaHead : isQuiz ? head : '<script defer src="/assets/tools.js"></script>';
    if (key !== "404") routes.push(url);
    const body = frame({
      lang, path: key === "404" ? "/404.html" : "/" + key, content: html, mode,
      singleLanguage: !!campaignGuide,
      translate: s => lang === "en" ? s : data[s],
      showQuizButton: key !== "fishing",
    });
    const alt = campaignGuide ? "" : Object.keys(languages)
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
${isQuiz || campaignGuide ? pixel : ""}${scripts}</head>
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
  const fish = fishing[lang];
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
    const list = key === "guides" && lang === "en"
      ? [...items, ...campaignGuides.map(guide => ({ ...guide, i: topics.indexOf("world") }))]
      : items;
    const collection = key === "guides" && lang === "en"
      ? '<p><a class="more" href="/article">Explore the article collection →</a> · Two short ads</p>' : "";
    page(key, label, desc, lead(label, desc) + filter + entries(list) + collection);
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
  const [firstPrompt, firstChoices] = fish.questions[0];
  const fishingLabels = { ...labels, next: fish.next, finish: fish.finish, "Quiz score": fish.score, "Checking your answers…": fish.checking };
  const fishingCopy = JSON.stringify({skills: fish.skills, questions: fish.questions, labels: fishingLabels}).replaceAll("<", "\\u003c");
  page(
    "fishing", fish.title, fish.description,
    `<script type="application/json" id="quiz-copy">${fishingCopy}</script>
    <section id="exam" class="play testing" data-direct>
      <section class="question">
        <div class="progress">
          <strong>${labels["Your Progress"]}</strong>
          <span><span class="counter">${labels["Question %n"].replace("%n", 1)}</span> / ${fish.questions.length}</span>
          <div class="dots">${fish.questions.map((_,i) => i ? "<i></i>" : '<i class="current"></i>').join("")}</div>
        </div>
        <div class="card prompt"><span class="tag">${fish.skills[0]}</span><h1>${firstPrompt}</h1></div>
        <div class="choices">${firstChoices.map((choice,i) => `<button data-choice="${i}"><b>${"ABCD"[i]}</b>${choice}</button>`).join("")}</div>
      </section>
      <button class="minor" data-action="restart">${labels["Restart the quiz"]}</button>
    </section><noscript>${about[9]}</noscript>
    <div class="wrap"><article id="about" class="panel reading">
      <h2>${fish.intro[0]}</h2><p>${fish.intro[1]}</p>
      <h3>${fish.intro[2]}</h3><p>${fish.intro[3]}</p><p>${fish.intro[4]}</p>
      <h3>${fish.intro[5]}</h3><p>${fish.intro[6]}</p>
      <h3>${fish.intro[7]}</h3><p>${fish.intro[8]}</p><p>${fish.intro[9]}</p>
    </article></div><dialog><div class="loader"></div><h2></h2></dialog>`,
    "quiz",
  );
  const nasa = spaceQuiz[lang];
  function quizPage(key, { title, description, skills, questions, about: heading, entry, popup = title }, guide) {
    const loadingDialog = key === "nasa" ? "" : '<dialog><div class="loader"></div><h2></h2></dialog>';
    const copy = JSON.stringify({ skills, questions, labels, entry }).replaceAll("<", "\\u003c");
    page(
      key, title, description,
      `<script type="application/json" id="quiz-copy">${copy}</script><section id="exam" class="landing"><div class="card cover"><h1>${popup}</h1><p class="subtitle">${about[1]}</p><button class="primary start" data-action="start" aria-describedby="note">${ui[6]}</button><p id="note">${entry?.notice ?? about[2]}</p></div></section><noscript>${about[9]}</noscript>
 <div class="wrap"><article id="about" class="panel reading"><h2>${heading}</h2><p>${description}</p>${guide}${next("guides", ui[1])}</article></div>${loadingDialog}`,
      "quiz",
    );
  }
  quizPage("intelligence", { title, description, skills, questions: paper, about: about[0], popup: translate("Ready To Begin?") },
    [3, 5, 7, 10].map((i) => `<h3>${about[i]}</h3><p>${about[i + 1]}</p>`).join(""));
  quizPage("nasa", nasa, nasaGuide[lang]);
  if (lang === "en") {
    for (const guide of [directory, ...campaignGuides]) {
      const prompt = guide.pollPrompt || (guide.pollSubject && `Do You Know What Really Happens At Adults-Only ${guide.pollSubject}?`);
      const poll = prompt ? questionTemplate.replace("{{prompt}}", prompt.replace("Adults-Only", "<span>Adults-Only</span>")) : "";
      const gate = gateTemplate.replace("{{key}}", guide.key)
        .replace("{{adCount}}", guide.twoAds ? "2" : "1")
        .replace("{{loading}}", guide.loading ?? "Loading ad…")
        .replace("{{poll}}", poll)
        .replace("{{arrow}}", guide.arrow ?? "")
        .replaceAll("{{notice}}", guide.notice ?? (guide.twoAds ? "View short ads to continue." : "One short ad first, then start."))
        .replace("{{headline}}", guide.name.replace("Adults-Only", "<span>Adults-Only</span>"));
      if (guide === directory) {
        const tiles = galleryGuides.map(({ key, name, desc }) =>
          `<a class="entry" data-item="${key}" href="/${key}"><div><h2>${name.replace("Adults-Only", "<span>Adults-Only</span>")}</h2><p>${desc}</p></div><b aria-hidden="true">→</b></a>`
        ).join("");
        const index = `<section id="beach-guide" class="article-directory">
          <div class="portal-heading"><h1>${guide.title}</h1><span id="read-count" role="status"></span></div>
          <div class="portal-grid">${tiles}</div>
        </section>`;
        page(guide.key, guide.title, guide.description, gate + index, "beaches guide-" + guide.theme);
        continue;
      }
      const article = read(guide.key + ".html")
        .replace(/<div class="lead">[\s\S]*?<\/div>/, '$&\n  <div id="guide-rest">')
        .replace("</article>", "  </div>\n</article>");
      const gallery = galleryGuides.includes(guide) ? " gallery-guide" : "";
      page(guide.key, guide.title, guide.description, gate + "\n" + article, "beaches guide-" + guide.theme + gallery);
    }
  }
  legal.forEach((k, i) => {
    const parts = [[7, 8], [9], [10], [12, 13]][i];
    const {ads, rewards} = publisherInfo(lang, {
      guideAccess: `Two completed ads open the article collection and its linked guides. Individual campaign links and optional question versions require one completed ad unless already unlocked in this tab. Access lasts for the tab when browser storage is available. You can read the guides directly from the Guides page without watching ads.`,
    });
    const quizTerms = `<h3>${title}</h3>${rewards}<h3>${nasa.title}</h3><p>${nasa.adInfo}</p><h3>${fish.intro[0]}</h3><p>${fish.intro[4]}</p>`;
    page(
      k,
      policy[i],
      policy[parts[0]],
      article(
        lead(policy[i], "") +
          parts.map((n) => `<p>${policy[n]}</p>`).join("") +
          (k === "privacy" ? `<h2>${ui[28]}</h2><p>${translate("Your saved pages stay in this browser under the key rainbow-bookmarks. They do not sync between devices. To remove one, open it from Saved and select Remove. Reloading the quiz clears the current attempt.")}</p>${next("saved", ui[4])}
            <h2>Google · Assertive Yield · Meta</h2>${ads}
            ${lang === "en" ? "<p>The fishing quiz reports QuizStart when the first results ad opens. When a rewarded ad starts on the article portal or a participating guide, we use Meta Pixel to report a QuizStart event. This records the ad start, not completion of the ad or a quiz.</p>" : ""}
            <h2>${policy[1]}</h2><p>${translate("Cloudflare processes web requests to deliver the site. If you email us, we receive your address and the details you send so we can reply. Do not include passwords or other sensitive information.")}</p>` : k === "terms" ? quizTerms : "") +
          (k === "about" ? `<p>${translate("The cover and guide images are AI-generated illustrations. They are not photographs of real events. To check a solution, compare each step with the question and report any missing assumptions.")}</p>` : "") +
          (k === "about" ? `<h2>${about[0]}</h2><p>${description}</p>${rewards}${next("intelligence", ui[5])}<h2>${nasa.about}</h2><p>${nasa.description}</p><p>${nasa.adInfo}</p>${next("nasa", nasa.title)}<h2>${fish.intro[0]}</h2><p>${fish.intro[4]}</p>${next("fishing", fish.title)}<h2>${policy[1]}</h2>` : "") +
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
if (fs.existsSync(previous)) fs.rmSync(previous, { recursive: true });
console.log(`${routes.length} pages across ${Object.keys(languages).length} languages.`);
