import { createShell, shellAssets, versionedAsset, languages, localized } from "../shell/index.mjs";
import fs from "node:fs";
import { publisherInfo } from "../shell/publisher.mjs";
import path from "node:path";
import { engineerLocales, englishLabels, localizeEngineer } from "./engineer-locales.mjs";

const read = (file) => fs.readFileSync("hub/" + file, "utf8").trim();
const rows = (name) =>
  read(name + ".txt")
    .split("\n")
    .map((line) => line.split("|"));
const shell = {
  name: "The Rainbow Hub",
  quizLabel: "Intelligence Test",
  logo: "/assets/art/logo.svg",
  quiz: ["/engineer", "Intelligence challenge"],
  navigation: [["/jobs", "Careers"], ["/guides", "Guides"], ["/topics", "Skills"], ["/tools", "Tools"]],
  extra: [["/plumber", "Plumbing challenge"], ["/examples", "Practice"], ["/saved", "Saved"]],
  information: [["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]],
  description: "Your place for everything jobs. Explore career paths, practise workplace skills and plan your next move, wherever you live.",
};
const frame = createShell(shell);
const spaceFrame = createShell({ ...shell, quiz: ["/engineer", "Engineering challenge"] });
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
const classicStyles = shellAssets(write, {ads: true});
const stylesheets = classicStyles + `<link rel="stylesheet" href="${asset("hub.css")}">`;
const plainStyles = shellAssets(write) + `<link rel="stylesheet" href="${asset("hub.css")}">`;
const sections = ["jobs", "topics", "guides", "examples", "tools"];
for (const asset of [
  "reward.js",
  "tools.js",
  "art/logo.svg",
  "art/photos",
])
  fs.cpSync("hub/" + asset, stage + "/assets/" + asset, { recursive: true });
for (const file of fs.readdirSync("hub/art/careers").filter(f => f.endsWith(".webp")))
  write("assets/careers/" + file, fs.readFileSync("hub/art/careers/" + file));
write("ads.txt", read("ads.txt") + "\n");
// Redirect retired paths even where the old HTML remains in a shared cache.
write(
  "_redirects",
  [
    ...["harvard", "oxford", "cambridge", "memory", "years-left"].map(key => `/${key} /engineer 302\n`),
    ...["photos", "marry", "soulmate", "future", "apartments"].map(key => `/${key} /guides 302\n`),
    ...["article", "beaches", "streaming", "mobilityscooter", "hearingaids",
      "dentalimplants", "courses", "perfectly"].map(key => `/${key} /guides 302\n`),
    ...Object.keys(languages).flatMap(lang => ["/intelligence", "/nasa", "/fishing"].map(path =>
      `${localized(lang, path)} /engineer 302\n`)),
    ...Object.keys(languages).filter(lang => lang !== "en").flatMap(lang => [
      // Legacy language links for non-challenge pages use the English library.
      ...["", ...sections, "saved", "about", "contact", "terms", "privacy"].filter(key => lang !== "pt" || key !== "").map(key =>
        `/${lang}${key ? "/" + key : ""} /${key} 302\n`),
      ...sections.map(section => `/${lang}/${section}/* /${section}/:splat 302\n`),
    ]),
  ].join(""),
);
write(
  "_headers",
  "/*\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n",
);
const title = "Would You Make The Perfect Engineer?";
const plumberTitle = "Do You Think Like A Plumber?";
const plumberDescription = "Follow a leak, read a pipe layout and work out how much water a building uses. Explore plumbing through practical decisions and get a score for each skill.";
function answerPositions(seed) {
  // Balanced positions with a stable order on resume.
  const positions = Array.from({length: 100}, (_, i) => i % 4);
  for (let i = positions.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return positions;
}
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
function intelligenceQuestions() {
  const [[, , , ...skills], ...rowsFromFile] = rows("questions");
  const original = rowsFromFile.map(([, prompt, a, b, c, d, index, why]) =>
    [prompt, [a, b, c, d], Number(index), why]);
  const groups = read("intelligence.txt").split(/^# .+$/m).slice(1);
  const positions = answerPositions(173);
  const bank = groups.map((group, skill) => [
    ...original.slice(skill * 2, skill * 2 + 2),
    ...group.trim().split("\n").map(row => {
      const [prompt, answer, b, c, d, why] = row.split("|");
      return [prompt, [answer, b, c, d], 0, why];
    }),
  ]);
  const questions = [2, 3].flatMap(round => tests.flatMap((test, skill) =>
    test[round].map(index => {
      const [prompt, options, correct, why] = bank[skill][index];
      const position = positions.pop();
      const choices = options.filter((_, i) => i !== correct);
      choices.splice(position, 0, options[correct]);
      return [prompt, choices, position, why];
    })));
  const stages = [0, 1].flatMap(round => tests.map(test => test[round]));
  return { questions, stages, skills };
}
function challengeQuestions(key) {
  if (key === "intelligence") return intelligenceQuestions();
  const blocks = read(key + ".txt").split(/^# /m).slice(1).map(block => block.trim().split("\n"));
  if (blocks.length !== (key === "engineer" ? 5 : 10)) throw Error("Unexpected round count: " + key);
  const stages = blocks.map(([name]) => name);
  const positions = answerPositions(347);
  const questions = blocks.flatMap(([name, ...rows]) => {
    if (rows.length !== 10) throw Error(name);
    return rows.map(row => {
      const fields = row.split("|");
      if (key === "engineer") {
        const [prompt, a, b, correct, why] = fields;
        if (fields.length !== 5 || fields.some(s => !s.trim()) || !["A", "B"].includes(correct)) throw Error(row);
        return [prompt, [a, b], correct === "A" ? 0 : 1, why];
      }
      if (fields.length !== 6 || fields.some(s => !s.trim())) throw Error(key + ": " + row);
      const [prompt, answer, b, c, d, why] = fields;
      const position = positions.pop();
      const choices = [b, c, d];
      choices.splice(position, 0, answer);
      return [prompt, choices, position, why];
    });
  });
  return { questions, stages };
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
const head = read("head.html");
const challengeStyle = `<link rel="stylesheet" href="${asset("intelligence.css")}">`;
const entryStyle = `<link rel="stylesheet" href="${asset("beach.css")}">`;
const entryScript = asset("beach.js");
function engineerOpening([heading, answers], labels) {
  return `<div id="beach-entry" class="warmup first" role="group" aria-labelledby="beach-title" aria-describedby="beach-note" tabindex="-1">
    <div class="beach-card">
      <div id="question-number">${labels.number} 1</div>
      <h1 id="beach-title" aria-live="polite">${heading}</h1>
      <div class="beach-options">
        ${answers.map(answer => `<button type="button" data-open aria-describedby="beach-note"><span>${answer}</span></button>`).join("")}
      </div>
      <p role="status"></p>
    </div>
    <p id="beach-note">${labels.opening}</p>
  </div>`;
}
const resumeHead = key => `<script>if (history.state?.${key}?.version === ${key === "engineer" ? 3 : 2}) {
  history.scrollRestoration = "manual";
  document.fonts?.load("900 24px Fraunces").catch(() => {});
  document.documentElement.classList.add("resuming");
}</script>` + head.replace("/assets/test.js", asset(key === "engineer" ? "engineer.js" : "test.js")).replace('<script defer src=', '<script defer blocking="render" src=');

// Reject malformed lesson content rather than publishing an incomplete page.
function lessonsFor(file, count) {
  const records = new Map();
  for (const [key, ...fields] of rows(file)) {
    if (!key || records.has(key) || fields.length !== count || fields.some(value => !value.trim()))
      throw Error(`Check ${file}: ${key}`);
    records.set(key, fields);
  }
  return key => {
    const fields = records.get(key);
    if (!fields) throw Error(`Missing ${file}: ${key}`);
    return fields.map(value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;"));
  };
}
const application = lessonsFor("applications", 1);
const assignment = lessonsFor("assignments", 4);
const fieldwork = lessonsFor("fieldwork", 5);
const variation = lessonsFor("variations", 3);
const toolLesson = lessonsFor("tool-lessons", 6);
const workshop = lessonsFor("workshops", 4);
const exercise = (question, solution) =>
  `<section class="practice"><h3>Try a different case</h3><p>${question}</p><details><summary>Check your reasoning</summary><p>${solution}</p></details></section>`;
const caseStudy = ([heading, context, method, question, solution]) =>
  `<h2>${heading}</h2><p>${context}</p><p>${method}</p>${exercise(question, solution)}`;

{
  const lang = "en";
  const translate = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const [ui, names, descriptions, info, about, policy, tools] = rows("copy").map(r => r.map(translate));
  const description = "Predict how a spacecraft moves, why a bridge bends and what makes a rover sink. Choose between two answers and see the reasoning behind each one you miss.";
  const href = key => "/" + key;
  const link = (key, s, cls = "") =>
    `<a class="${cls}" href="${href(key)}">${s}</a>`;
  const next = (key, s) => link(key, s + " →", "more");
  const cta = (big = false) =>
    link(
      "engineer",
      ui[big ? 6 : 5] + " <span>→</span>",
      big ? "btn big" : "btn yellow small",
    );
  const legal = ["about", "contact", "privacy", "terms"];
  // Keep the multilingual space challenge under explicit locale prefixes.
  const spacePath = (id, path) => `/${id}${path}`;
  function page(key, name, desc, html, mode = "", locale = lang, frameOptions = {}) {
    const route = key === "intelligence" ? "/engineer" : href(key);
    const localizePath = key === "engineer" ? spacePath : localized;
    const url = localizePath(locale, route);
    const multilingual = key === "engineer";
    const alternates = multilingual ? [...Object.keys(engineerLocales), "x-default"].map(id =>
      `<link rel="alternate" hreflang="${id}" href="${origin + localizePath(id === "x-default" ? "en" : id, route)}">`).join("") : "";
    const isQuiz = mode === "quiz";
    const useAds = isQuiz || mode === "beach" || key === "" || sections.some(section => key.startsWith(section + "/"));
    const quizStyle = key === "engineer" ? entryStyle + `<link rel="stylesheet" href="${asset("engineer.css")}">`
      : key === "plumber" ? challengeStyle + `<link rel="stylesheet" href="${asset("plumber.css")}">` : challengeStyle;
    const scripts = isQuiz ? quizStyle + resumeHead(key)
      : mode === "beach" ? `<script>if ([...new URLSearchParams(location.search).keys()].some(k => /^utm(?:_|$)/i.test(k))) document.documentElement.classList.add("beach-utm","beach-entry");</script>
      ${entryStyle}
      <script type="module" src="${entryScript}"></script>`
      : '<script defer src="/assets/tools.js"></script>';
    if (key !== "404") routes.push(url);
    const renderFrame = multilingual && locale === "en" ? spaceFrame : frame;
    const body = renderFrame({
      lang: locale, path: key === "404" ? "/404.html" : route, localizePath, content: html, mode,
      singleLanguage: !multilingual, showQuizButton: !isQuiz,
      locales: engineerLocales, navigationLang: "en", ...frameOptions,
    });
    write(
      url === "/" ? "index.html" : url.slice(1) + ".html",
      `<!doctype html><html lang="${locale}"${locale === "ar" ? ' dir="rtl"' : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${key ? name + " | The Rainbow Hub" : "The Rainbow Hub - Your place for everything jobs."}</title>
<meta name="description" content="${desc}"><link rel="canonical" href="${origin + url}">${alternates}
<link rel="icon" href="/assets/art/logo.svg">${key === "intelligence" ? classicStyles : useAds ? stylesheets : plainStyles}${key === "saved" || key === "404" ? '<meta name="robots" content="noindex">' : ""}
${isQuiz || mode === "beach" ? pixel : ""}${scripts}</head>
${body}</body></html>`,
    );
  }
  function challenge(key, pageTitle, intro, heading, scoreLabel, locale = "en") {
    const original = challengeQuestions(key);
    const translation = locale === "en" ? null :
      localizeEngineer(locale, JSON.parse(read("engineer/" + locale + ".json")), original, shell);
    const { questions, stages, skills = stages } = translation ?? original;
    const engineering = key === "engineer";
    const labels = translation?.labels ?? (engineering ? englishLabels : { "Skill areas": scoreLabel });
    const opening = engineering ? engineerOpening(questions[0], labels) :
      `<div class="card cover" data-challenge="${key}"><h1>${heading}</h1><p class="subtitle">Quick questions · instant feedback</p><button class="primary start" data-action="start" aria-describedby="note">Start Test</button><p id="note">${about[2]}</p></div>`;
    const copy = JSON.stringify({
      skills, questions, attemptKey: key, labels, stages, resultAds: 0, reviewAd: false,
    }).replaceAll("<", "\\u003c");
    page(
      key, translation?.title ?? pageTitle, translation?.description ?? intro,
      `<script type="application/json" id="quiz-copy">${copy}</script><section id="exam" class="landing"${engineering ? ` data-engineering` : ""}>${opening}</section><noscript>${translation?.noscript ?? about[9]}</noscript>
      <div class="wrap"><article id="about" class="panel reading">${key === "intelligence" ? `<h2>About the intelligence test</h2><p>${intro}</p>` : ""}${translation?.guide ?? read(key + "-guide.html")}${next("jobs", translation?.careers ?? "Explore more careers")}</article></div><dialog><div class="loader"></div><h2></h2></dialog>`,
      "quiz", locale, translation?.frameOptions,
    );
  }
  for (const locale of Object.keys(engineerLocales))
    challenge("engineer", title, description, null, "Engineering skills", locale);
  challenge("plumber", plumberTitle, plumberDescription, plumberTitle, "Plumbing skills");
  challenge("intelligence", "Can You Pass This Intelligence Test?", "Test your reasoning with patterns, logic puzzles, word challenges, spatial problems and mental maths.", "Ready To Begin?", "Skill areas");
  function featurePage(key, description) {
    const story = read(key + ".html");
    // Publish only the selected archive photos and their responsive variants.
    for (const file of new Set([...story.matchAll(/\/assets\/(art\/perfectly\/[\w-]+\.webp)/g)].map(m => m[1])))
      write("assets/" + file, fs.readFileSync("hub/" + file));
    const title = story.match(/<h1>([^<]+)<\/h1>/)[1];
    page(key, title, description, read("travel-entry.html") + "\n" + story, "beach");
  }
  featurePage("beach",
    "Discover a shipwreck revealed by the tide, a heart hidden in the cliffs and eight more coastal surprises, with tips on when and where to look.");
  featurePage("hotels",
    "From breakfast with giraffes in Nairobi to a bedroom beneath a lagoon in Dubai, discover ten unusual hotels and what to check before you book.");
  featurePage("allinclusive",
    "Take a picnic by boat, try a flying trapeze or skate above a mountain lake. Discover ten all-inclusive stays and what to ask before you book.");
  featurePage("events",
    "See balloons glow after dark, lanterns float out to sea and a ship built to burn. Find out when to catch ten unusual events around the world.");
  featurePage("stream",
    "Ten series that play with time, memory and perspective. Find your next show with spoiler-free recommendations and details to watch for.");
  featurePage("pt",
    "Look twice at ten real photographs, from a wedding cake ambush to a very short flight over snow. Spot the details that make a split second worth keeping.");
  featurePage("nursing",
    "A guide for families to ten changes nurses may notice near the end of life, how to offer comfort and when to call the care team.");
  featurePage("surgeries",
    "From heart bypass surgery to a lung transplant, explore ten demanding recoveries, what daily life can look like and how to plan for help at home.");
  const lead = (name, desc, tag = "") =>
    `<div class="lead">${tag ? `<span class="label">${tag}</span>` : ""}<h1>${name}</h1><p>${desc}</p></div>`;
  const section = (name, more = "") =>
    `<div class="row heading"><h2>${name}</h2>${more ? next(more, ui[10]) : ""}</div>`;
  const article = (s) => `<article class="panel reading">${s}</article>`;
  const save = (key) =>
    `<button class="bookmark" data-key="${key}" data-save="${ui[27]}" data-remove="${ui[30]}" aria-pressed="false">${ui[27]}</button>`;
  const plumberPromo = `<section class="mini panel"><h2>${plumberTitle}</h2>${link("plumber", "Try plumbing →", "btn yellow small")}</section>`;
  const promo = `<section class="mini panel"><h2>Can You Solve These Reasoning Challenges?</h2>${cta()}</section>`;
  const topic = (i) => "topics/" + topics[i];
  const cards = (indices) =>
    `<div class="grid">${indices.map((i) => link(topic(i), scene(i) + `<div class="pad"><h3>${names[i]} →</h3><p>${descriptions[i]}</p></div>`, "panel profile")).join("")}</div>`;
  const entries = (items, photos = false) =>
    `<div class="list panel">${items.map(({ key, i, name, desc, label }) => `<a class="entry" data-item="${key}" href="${href(key)}">${photos ? scene(i, "thumb") : ""}<div>${label || i != null ? `<span class="label">${label || names[i]}</span>` : ""}<h3>${name}</h3>${desc ? `<p>${desc}</p>` : ""}</div><b>→</b></a>`).join("")}</div>`;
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
  // Long-form copy: one # record per page, ## headings and plain paragraphs.
  function articlesFor(file, keys) {
    const records = new Map();
    for (const block of read(file + ".txt").split(/^# /m).slice(1)) {
      const [key, ...parts] = block.trim().split(/^## /m);
      const name = key.trim();
      if (records.has(name) || !parts.length || !keys.includes(name)) throw Error(file + ": " + name);
      records.set(name, parts.map(part => {
        const [heading, ...copy] = part.trim().split(/\n+/).map(translate);
        if (!heading || !copy.length) throw Error("Empty section: " + name);
        return "<h2>" + heading + "</h2>" + copy.map(p => "<p>" + p + "</p>").join("");
      }));
    }
    for (const key of keys) if (!records.has(key)) throw Error("Missing " + file + ": " + key);
    return key => records.get(key);
  }
  const references = rows("resources");
  function resources(name) {
    const items = references.filter(([title]) => title === name);
    return !items.length ? "" : "<h2>Further reading</h2><ul>" +
      items.map(([, label, url]) => `<li><a href="${url}">${translate(label)}</a></li>`).join("") + "</ul>";
  }
  const planning = rows("career-guides");
  const careerPractice = articlesFor("career-practice", planning.map(([name]) => name));
  const careerGuides = planning.map(([name, desc, heading, method, example, caseText, question, solution]) => {
    const key = "guides/" + slug(name);
    if (!solution || guides.some(g => g.key === key)) throw Error(name);
    page(key, name, desc, article(
      `<div class="row">${link("guides", "← Career guides")}${save(key)}</div>` +
      lead(name, desc, "Career skills") + scene(6, "feature") +
      `<h2>${heading}</h2><p>${method}</p><h2>${example}</h2><p>${caseText}</p>` +
      careerPractice(name).join("") + exercise(question, solution) + resources(name) + next("jobs", "Explore careers")
    ));
    return { key, i: 6, name, desc };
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

  const fields = [], jobs = [];
  for (const [id, ...parts] of rows("jobs")) {
    if (id.startsWith("#")) {
      const [name, desc] = parts;
      fields.push({ photo: id.slice(1), key: "jobs/" + id.slice(1), name, desc, roles: [] });
      continue;
    }
    const field = fields.at(-1);
    const [index, desc, day, training, task] = parts;
    if (parts.length !== 5 || !topics[index] || parts.some(p => !p)) throw Error(id);
    const job = { name: id, field, i: Number(index), desc, day, training, task, key: "jobs/" + slug(id) };
    field.roles.push(job);
    jobs.push(job);
  }
  for (const guide of guides) {
    const [role, heading, question, solution] = assignment(guide.name);
    guide.job = jobs.find(job => job.name === role);
    if (!guide.job) throw Error("Missing career: " + role);
    guide.assignment = `<h2>${heading}</h2><p>${question}</p><details><summary>How a professional might approach it</summary><p>${solution}</p></details>`;
  }
  const skillRoutes = articlesFor("skill-routes", topics);
  const sectors = articlesFor("sectors", fields.map(field => field.photo));
  const profiles = articlesFor("profiles", jobs.map(job => job.name));

  const photo = (key, cls = "scene") => `<img class="${cls}" alt="" width="1120" height="747" src="/assets/careers/${key}.webp" srcset="/assets/careers/${key}-sm.webp 560w, /assets/careers/${key}.webp 1120w" sizes="(max-width:600px) 95vw, ${cls === "scene" ? "380px" : "760px"}" ${key === "hero" ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
  const fieldCards = fields.map(({key, photo: image, name, roles}) =>
    link(key, photo(image) + `<div class="pad"><h3>${name} <b>↗</b></h3><p>${roles.map(r => r.name).join(" · ")}</p></div>`, "panel profile")
  ).join("");
  const careerLinks = (list) => `<nav class="related-jobs" aria-label="Related careers">${list.map(job => link(job.key, job.name + " →")).join("")}</nav>`;
  const inPractice = i => `<h2>Where this skill comes up at work</h2>${careerLinks(jobs.filter(job => job.i === i))}`;
  const search = `<form class="job-search" action="/jobs" role="search"><input type="search" name="q" aria-label="Find a career" placeholder="Job title or keyword"><button>Search <span>→</span></button></form>`;
  const hero = `<section class="hero panel"><div class="intro"><h1>Your place for <em>everything jobs.</em></h1><p>See what people do at work, how they got there and what you could try next.</p>${search}<div class="quick-links">Explore ${link("jobs/nurse","Nursing")} ${link("jobs/software-developer","Software")} ${link("jobs/chef","Cooking")}</div></div>${photo("hero","portrait")}</section>`;
  const jobIntro = "Explore what different jobs involve, compare routes into work and practise the skills you need in your next role.";
  const jobList = list => entries(list.map(job => ({...job, i: null, label: job.field.name})));
  page("jobs", "Explore careers", jobIntro,
    lead("Explore careers", jobIntro) +
    `<div class="filters"><input id="filter" type="search" placeholder="Job title or keyword" aria-label="Find a career"><select id="topic" aria-label="Career field"><option value="">All fields</option>${fields.map(f=>`<option>${f.name}</option>`).join("")}</select></div>
    <p id="empty" hidden>No matching careers. Try a different word or choose All fields.</p>` +
    jobList([...jobs].sort((a,b) => a.name.localeCompare(b.name))) +
    article(`<h2>Finding the right job title locally</h2><p>Different employers can use the same title for different work. Start with the tasks that interest you. For example, someone who organises deliveries might search for dispatch, transport planning or distribution. Try those terms in the language used by local employers.</p><p>Compare the responsibilities in three local adverts. Which decisions belong to this role? Who checks the work? For a way of comparing occupations across borders, see the <a href="https://ilostat.ilo.org/methods/concepts-and-definitions/classification-occupation/">International Labour Organization’s guide to occupations</a>.</p>`));
  for (const field of fields) {
    page(field.key, field.name + " careers", field.desc,
      `<section class="panel topic">${photo(field.photo)}${lead(field.name, field.desc, "Careers")}</section>` +
      section("Explore the roles", "jobs") + jobList(field.roles) +
      article(sectors(field.photo).join("") + resources(field.name)) +
      section("What would you enjoy doing?") + article(field.roles.map(j=>`<h3>${link(j.key, j.name)}</h3><p>${j.task}</p>`).join("")) +
      (field.photo === "engineering" ? promo : field.photo === "trades" ? plumberPromo : ""));
    for (const job of field.roles) {
      const { key, name, desc, day, training, task } = job;
      const skills = guides.filter(g => g.job === job);
      if (!skills.length) throw Error("Missing practice: " + name);
      const [role, setting, ...development] = profiles(name);
      const jobBody = `${role}<h2>A day on the job</h2><p>${day}</p>${setting}
        ${name === "Physiotherapist" ? development.shift() : ""}<h2>How to get started</h2><p>${training}</p>${development.join("")}`;
      const contents = [];
      const indexed = jobBody.replace(/<h2>(.*?)<\/h2>/g, (_, label) => {
        const id = slug(label);
        contents.push(`<li><a href="#${id}">${label}</a></li>`);
        return `<h2 id="${id}">${label}</h2>`;
      });
      page(key, name + " career guide", desc, article(
        `<div class="row">${link(field.key, "← " + field.name)}${save(key)}</div>` +
        lead(name, desc, "Job profile") + photo(field.photo, "feature") +
        `<details><summary>In this guide</summary><ul>${contents.join("")}</ul></details>${indexed}
        <aside><h3>Try the work</h3><p>${task}</p>${skills.map(skill => next(skill.key, "Practise: " + skill.name)).join("<br>")}</aside>
        ${resources(name)}
        <h2>Compare related roles</h2>` + careerLinks(field.roles.filter(other => other !== job)) +
        `<h2>Plan your next move</h2>` + careerLinks(careerGuides) +
        (field.photo === "engineering" ? next("en/engineer", title) : "") +
        (key === "jobs/nurse" ? next("nursing", "10 Signs Nurses See At The End Of Life") : "") +
        (key === "jobs/physiotherapist" ? next("surgeries", "The Surgeries With the Toughest Recovery") : "") +
        (key === "jobs/video-editor" ? next("stream", "10 Streaming Shows With A Unique Surprise") : "") +
        (key === "jobs/graphic-designer" ? next("pt", "10 Perfectly Timed Photos With A Unique Surprise") : "") +
        (key === "jobs/tour-guide" ? next("beach", "10 Beaches With A Unique Surprise") + "<br>" + next("events", "10 Events With A Unique Surprise") : "") +
        (key === "jobs/hotel-receptionist" ? next("hotels", "10 Hotels With A Unique Surprise") + "<br>" + next("allinclusive", "10 All-Inclusive Hotels With A Unique Surprise") : "")
      ));
    }
  }
  const all = topics.map((_, i) => i);
  const toolsGrid = (list) =>
    `<div class="grid">${list.map(({ key, name, desc }) => link(key, `<h3>${name}</h3><p>${desc}</p><strong class="more">${tools[46]} →</strong>`, "tool panel pad")).join("")}</div>`;
  const feature = html => `<section class="panel reading" style="margin-block:36px">${html}</section>`;
  const libraryHelp = {
    guides: `<h2>Choose a method to practise</h2>
      <p>If you get stuck at the start of a problem, look for a guide about drawing a table, making a sketch or working backwards. If you get as far as a plausible answer but struggle to check it, try estimation, counterexamples or reading for exceptions.</p>
      <p>Read the first case with a pencil in hand. On the second case, cover the solution and write down the first decision you would make. Compare that step with the explanation before checking the final answer.</p>`,
    examples: `<h2>Find the step that changed your answer</h2>
      <p>Try a problem before reading its solution. Write down the clue or calculation you relied on. In the follow-up problem, look for the detail that changed: a time limit, a direction, the size of a group or the meaning of a word.</p>
      <p>If the two answers disagree, return to the first line where your working differs. A missed condition calls for a different fix from a misplaced decimal. Save the example and try it again with your own numbers.</p>`,
    saved: `<h2>Build a short practice list</h2>
      <p>Save two job profiles, a guide that explains a method and a worked example that uses it. On your next visit, open the example first. If you can explain the answer without the guide, open the example and choose Remove to take it off this list.</p>
      <p>This list lives in this browser on this device. It won’t appear in another browser or after clearing site data. To keep a permanent copy, use your browser’s bookmarks.</p>
      ${next("guides", "Browse guides")} ${next("examples", "Browse examples")}`,
  };
  page("", ui[9], jobIntro,
    hero + section("Browse by career field", "jobs") + '<div class="grid">' + fieldCards + '</div>' +
    promo + section("Plan your next move", "guides") + entries(careerGuides) +
    section("Career tools", "tools") + toolsGrid([utilities[0], utilities[2], utilities[7]]),
    "home");
  page("topics", "Workplace skills", info[0], lead("Workplace skills", info[0]) + cards(all) + feature(`<h2>Where should I start?</h2><p>For a calculation, start with number sense. If the calculation makes sense but the question does not, look at critical reading instead. For a diagram, decide whether the hard part is locating a place on a map or imagining how an object moves. Geography and spatial thinking give you different ways to check your picture.</p><p>For a practical project, pair two topics. Use career skills to plan a deadline and everyday decisions to see what happens if a task takes longer than expected.</p>`) + promo);
  for (const i of all) {
    const subset = (items) => items.filter((x) => x.i === i);
    const [heading, situation, activity, sample] = workshop(topics[i]);
    const lessons = subset(guides),
      cases = subset(examples);
    const topicLead = `<section class="panel topic">${scene(i)}${lead(names[i], descriptions[i], ui[0])}</section>`;
    page(
      topic(i),
      names[i],
      descriptions[i],
      topicLead + article(skillRoutes(topics[i]).join("") + inPractice(i)) +
        section(ui[1], "guides") +
        entries(lessons) +
        section(ui[16], "examples") +
        entries(cases) +
        feature(`<h2>${heading}</h2><p>${situation}</p><p>${activity}</p>${next(byExample.get(sample).key, "Try it: " + sample)}`) +
        promo,
    );
    const bar = (key) =>
      `<div class="row">${link(topic(i), "← " + names[i])}${save(key)}</div>`;
    lessons.forEach(({ key, name, desc, content, related, check, assignment, job }, j) => {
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
             ${caseStudy(fieldwork(name))}${assignment}${next(job.key, "Career guide: " + job.name)}
             ${key.endsWith("flat-map") ? '<p>Further reading: <a href="https://www.usgs.gov/faqs/how-are-different-map-projections-used">How map projections change distances and areas (USGS)</a>.</p>' : ""}
             <h2>${ui[16]}</h2>${related.map(id => practice(byExample.get(id))).join("")}
             <h2>${ui[31]}</h2>${next(lessons[(j + 1) % lessons.length].key, lessons[(j + 1) % lessons.length].name)}`,
        ),
      );
    });
    cases.forEach(({ key, id, name, content }, j) => {
      const [prompt, answer, why] = content.slice(-3);
      const [note, question, solution] = variation(id);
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
      <details${i === 2 ? "" : " open"}><summary>${info[8]}</summary><h2>${answer}</h2><p>${why}</p><p>${note}</p></details>
      ${exercise(question, solution)}${i === 2 ? "</details>" : ""}
      <h2>${ui[18]}</h2><p>${method.content[0]}</p>${next(method.key, method.name)}<h2>On the job</h2><p>${application(id)[0]}</p>${careerLinks(jobs.filter(job => job.i === i))}
      <h2>${ui[20]}</h2>${practice(again)}
      <p>${next(cases[(j + 1) % cases.length].key, ui[23])}</p>`,
        ),
      );
    });
  }
  for (const [key, label, desc, items] of [
    ["guides", "Career guides", "Choose a direction, prepare an application or build a skill for work.", [...careerGuides, ...guides].sort((a,b)=>Number(b.i === 6) - Number(a.i === 6))],
    ["examples", ui[16], info[2], examples],
    ["saved", ui[28], ui[29], [...jobs.map(j=>({...j,i:null,label:j.field.name})), ...careerGuides, ...guides, ...examples]],
  ]) {
    const filter =
      key === "saved"
        ? '<div id="saved"></div>'
        : `<div class="filters"><input type="search" id="filter" placeholder="${ui[25]}" aria-label="${ui[25]}"><select id="topic" aria-label="${ui[0]}"><option value="">${ui[32]}</option>${names.map((n) => `<option>${n}</option>`).join("")}</select></div><p id="empty" hidden>${ui[26]}</p>`;
    page(key, label, desc, lead(label, desc) + filter + entries(items) + feature(libraryHelp[key]));
  }
  page("tools", ui[35], info[3], lead(ui[35], info[3]) + toolsGrid(utilities) +
    feature(`<h2>Choose a calculator by the question</h2>
      <p>Use unit price for “how much for one?” and percentage change for “how much more than before?” If you have two scores that count differently towards a final mark, use the weighted mean. Convert both scores to the same scale first.</p>
      <p>For a reading assignment, estimate the reading time, add a block for notes, then divide the session with the study planner. The timer tracks the block you choose. It does not change the plan or save your progress.</p>
      <p>Each tool includes a worked case. Try it with the starting values, then change one input and predict which way the answer will move. Entries are processed in this page; keep your own copy before leaving.</p>`));
  const toolPractice = articlesFor("tool-practice", utilities.map(tool => tool.id));
  utilities.forEach(({ key, name, desc, start, id }, j) => {
    const lesson = toolLesson(id);
    const related = byExample.get(lesson[5]);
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
          `<form id="utility" data-id="${id}">${body}</form><output class="tip" aria-live="polite"></output><script type="application/json" id="labels">${JSON.stringify(tools)}</script>` +
          caseStudy(lesson) + toolPractice(id).join("") + next(related.key, "Worked example: " + related.name),
      ),
    );
  });
  policy[9] = "Have a question or spotted a mistake? Send the page address and describe the step that needs attention. Please leave out personal or sensitive information.";
  policy[10] = "The study tools calculate results in your browser. Saved links use local storage. Each career challenge uses the current tab’s history to maintain your attempt.";
  const information = {
    about: `<h2>What you will find here</h2>
      <p>Our job profiles explore work across nine fields. Each includes a realistic scenario, a route to investigate in your region and a task you can try without applying. Pay, qualifications and job titles vary by location. Check the current requirements with local employers and professional bodies.</p><p>Our eight skill topics connect ideas that people use on the job. Reading a chart involves both numbers and language. Planning a journey uses a map, a timetable and a decision about how much spare time to allow. The examples let you practise each part without a timer.</p>
      <h2>How to check our reasoning</h2>
      <p>Each worked example starts with the information you need. We explain a route to the answer, then change a condition so you can check whether the method still applies. There can be more than one valid approach. For open questions, compare your assumptions with ours rather than looking for a word-for-word match.</p>
      <p>If you find a question with two possible answers, send us both interpretations and the sentence that makes them possible. We can then check the wording, calculation and related examples together.</p>`,
    contact: `<h2>Report a correction</h2>
      <p>Include the heading, the sentence or figure you think is wrong and your proposed correction. For a calculation, include the units and show how you arrived at the alternative result. A link to a reliable reference is helpful for a factual correction.</p>
      <h2>Get help with the site</h2>
      <p>For a problem with a tool or the challenge, tell us which browser and device you used, what you selected and what appeared next. Remove tracking parameters from the page address and crop out names, notifications and other personal details from screenshots.</p>
      <p>For a privacy question, use “Privacy” in the subject line and describe the page or feature involved. We do not need your answers, passwords or account details.</p>`,
    privacy: `<h2>What stays on the page</h2>
      <p>If you follow a RichAds campaign to our beach feature, we send the ad click identifier to RichAds when the first rewarded ad starts. We do not include your answer. To avoid counting the same click twice, we use a hashed identifier in this browser for 30 days. Expired entries are cleared on a later qualifying visit. You can clear site data in your browser.</p>
      <p>Search filters, calculator entries and flashcards are handled by the page. The tools do not create a user account or send your entries to us for marking. Avoid entering private information into practice questions or flashcards.</p>
      <p>Publisher tags are omitted from the library indexes, Saved, the information pages and our error page. Following an external link takes you to a different provider with its own privacy practices.</p>`,
    terms: `<h2>Using examples and tools</h2>
      <p>The examples use simplified situations. A price comparison assumes comparable quantities, a timetable assumes stated journey times and a map exercise may use straight-line distances. Check actual prices, schedules and route conditions before making arrangements.</p>
      <p>Calculators may round the number displayed. Keep the original inputs when you need to check a calculation. Save a separate copy of any notes you want to keep; a saved link is not a backup of your work.</p>
      <h2>Sharing a lesson</h2>
      <p>To discuss an exercise with a class or study group, share its page address and title. If you want to reproduce material in a publication or on another website, tell us which parts you want to use and where they would appear.</p>`,
  };
  legal.forEach((k, i) => {
    const parts = [[7, 8], [9], [10], [12, 13]][i];
    const {ads, rewards} = publisherInfo(lang);
    const quizTerms = `<h3>Engineering, plumbing and intelligence challenges</h3>${rewards}`;
    page(
      k,
      policy[i],
      policy[parts[0]],
      article(
        lead(policy[i], "") +
          parts.map((n) => `<p>${policy[n]}</p>`).join("") + information[k] +
          (k === "privacy" ? `<h2>${ui[28]}</h2><p>Saved pages stay in this browser under rainbow-bookmarks. To remove one, open Saved and select Remove. Each challenge keeps your choices in the current tab’s history so you can continue through page reloads. Restarting clears the attempt. A fresh link starts a new attempt.</p>${next("saved", ui[4])}
            <h2>Google · Assertive Yield · Meta</h2>${ads}
            <h2>${policy[1]}</h2><p>${translate("Cloudflare processes web requests to deliver the site. If you email us, we receive your address and the details you send so we can reply. Do not include passwords or other sensitive information.")}</p>` : k === "terms" ? quizTerms : "") +
          (k === "about" ? `<p>${translate("The cover and guide images are AI-generated illustrations. They are not photographs of real events. To check a solution, compare each step with the question and report any missing assumptions.")}</p>` : "") +
          (k === "about" ? `<h2>${about[0]}</h2><p>${description}</p>${next("en/engineer", "Try engineering")}<h2>${plumberTitle}</h2><p>${plumberDescription}</p>${next("plumber", "Try plumbing")}<h2>Intelligence challenge</h2><p>Spot patterns, follow clues and compare five reasoning skills.</p>${next("engineer", "Try the intelligence challenge")}${rewards}<h2>${policy[1]}</h2>` : "") +
          (k === "contact" ? `<h2>${policy[2]}</h2><p>${policy[10]}</p>${next("privacy", policy[2])}<h2>${policy[1]}</h2>` : "") +
          (i === 1
            ? '<a href="mailto:contact@therainbowhub.com">contact@therainbowhub.com</a>'
            : link("contact", policy[1])),
      ),
    );
  });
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
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.filter(url => url !== "/saved").map((u) => `<url><loc>${origin + u}</loc></url>`).join("")}</urlset>`,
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
console.log(`${routes.length} pages: English careers and challenges.`);
