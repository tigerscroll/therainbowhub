"use strict";
let {
  skills,
  questions: paper,
  labels,
  entry,
  stages,
  resultAds = 2,
  reviewAd = false,
} = JSON.parse(document.getElementById("quiz-copy").textContent);
function t(key, n) {
  return (labels[key] ?? key).replace("%n", n);
}
const total = paper.length;
const perSkill = total / skills.length;
const stageSize = stages && total / stages.length;
const skillIndex = (i) => stages ? Math.floor(i / stageSize) % skills.length : Math.floor(i / perSkill);
const answers = [];
const skillScores = [];
const correct = (i) => answers[i] === paper[i][2];
const exam = document.querySelector("#exam");
const direct = exam.hasAttribute("data-direct");
let selectedChoice = null;
let slideFrame;
const modal = document.querySelector("main > dialog");
let landing = exam.innerHTML;
const restart = () =>
  `<button class="minor" data-action="restart">${t("Restart the quiz")}</button>`;
let pending = false,
  trackedStart = false,
  resultAdsCompleted = 0;
const canRequestAds = () =>
  !!window.googletag || /^(www\.)?therainbowhub\.com$/.test(location.hostname);

function trackFirstStart() {
  if (trackedStart) return;
  trackedStart = true;
  window.trackQuizStart();
}

function render(html, screen = "play") {
  exam.className = screen;
  exam.innerHTML = html;
  window.scrollTo(0, 0);
}

// Keep scrolling back to the prompt when its height changes.
function slideToQuestion() {
  cancelAnimationFrame(slideFrame);
  const screen = exam.querySelector(".question");
  const from = window.scrollY;
  if (from <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, 0);
    return;
  }

  const start = performance.now();
  function slide() {
    if (!screen.isConnected) return;
    const remaining = Math.max(0, 1 - (performance.now() - start) / 300);
    window.scrollTo(0, Math.round(from * remaining ** 3));
    if (remaining > 0) slideFrame = requestAnimationFrame(slide);
  }
  slideFrame = requestAnimationFrame(slide);
}

function showChoice(button) {
  button.classList.add("picked");
  button.querySelector("b").textContent = "✦";
  exam.querySelectorAll("[data-choice]").forEach((el) => (el.disabled = true));
  if (!direct) return;
  const next = document.createElement("button");
  next.className = "primary";
  next.dataset.action = "next";
  next.textContent = (answers.length + 1 === total ? labels.finish : labels.next) + " →";
  exam.querySelector(".question").append(next);
  cancelAnimationFrame(slideFrame);
  next.scrollIntoView({
    block: "center",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}

function illustration([, , , why, photo, detail], review = false) {
  if (detail) return `<p class="fish-clue">${detail}</p>`;
  if (!photo) return "";
  const alt = !review && skillIndex(answers.length) === 1 ? why.replaceAll('"', "&quot;") : "";
  return `<img class="catch-photo" src="/assets/art/fishing/${photo}.webp" alt="${alt}" width="560" height="280" ${review ? "loading=lazy" : ""}>`;
}

// Use the spare space in the card without moving the answers down.
function fitPrompt() {
  const title = exam.querySelector(".prompt h1");
  if (!title) return;
  title.style.removeProperty("font-size");
  const style = getComputedStyle(title);
  const height = title.offsetHeight;
  const base = parseFloat(style.fontSize);
  let best = Math.floor(base);
  let limit = Math.min(36, Math.round(title.clientWidth / 9));
  while (best < limit) {
    const size = Math.ceil((best + limit) / 2);
    title.style.fontSize = size + "px";
    if (title.offsetHeight <= height && title.scrollWidth <= title.clientWidth) best = size;
    else limit = size - 1;
  }
  title.style.fontSize = best > base ? best + "px" : "";
}
if (stages) {
  exam.setAttribute("data-stages", "");
  window.addEventListener("resize", fitPrompt);
}

function question(translating = false) {
  const n = answers.length;
  exam.querySelector('[data-action="next"]')?.remove();
  if (translating && direct) {
    exam.querySelector(".progress strong").textContent = t("Your Progress");
    exam.querySelector(".minor").textContent = t("Restart the quiz");
  } else if (!n || !exam.querySelector(".question")) {
    render(
      `<section class="question">
      ${stages ? "" : `<div class="progress">
        <strong>${t("Your Progress")}</strong><span><span class="counter"></span> / ${total}</span>
        ${direct ? `<progress class="fishing-progress" max="${total}"></progress>` : '<div class="dots"></div>'}
      </div>`}
      <div class="card prompt"></div>
      <div class="choices"></div>
    </section>${restart()}`,
      "play testing",
    );
  }
  const [prompt, choices] = paper[n];
  const number = t("Question %n", n + 1);
  if (!stages) exam.querySelector(".counter").textContent = number;
  if (direct) {
    const bar = exam.querySelector(".fishing-progress");
    bar.value = n + 1;
    bar.setAttribute("aria-label", t("Your Progress"));
  } else if (!stages) {
    exam.querySelector(".dots").innerHTML = paper
      .map((_, i) => `<i class="${i < n ? "past" : i === n ? "current" : ""}"></i>`)
      .join("");
  }
  exam.querySelector(".prompt").innerHTML = `
    <span class="tag">${stages ? stages[Math.floor(n / stageSize)][0] + " · " + t("Question %n", n % stageSize + 1) + " of " + stageSize : skills[skillIndex(n)]}</span>
    ${stages ? `<progress class="stage-progress" aria-label="Round progress" value="${n % stageSize + 1}" max="${stageSize}"></progress>` : ""}
    <h1>${prompt}</h1>${direct ? illustration(paper[n]) : ""}`;
  exam.querySelector(".choices").innerHTML = choices
    .map(
      (choice, i) =>
        `<button data-choice="${i}"><b>${"ABCD"[i]}</b>${choice}</button>`,
    )
    .join("");

  if (stages) fitPrompt();
  if (selectedChoice !== null) showChoice(exam.querySelector(`[data-choice="${selectedChoice}"]`));
  else if (n) slideToQuestion();
}

function checkpoint() {
  const end = answers.length;
  const start = end - stageSize;
  const stage = start / stageSize;
  const next = stages[stage + 1];
  const score = answers.slice(start).filter((_, i) => correct(start + i)).length;
  const title = score === stageSize ? "Perfect round!" : score >= stageSize * .9 ? "On fire!" :
    score >= stageSize * .7 ? "Nicely done!" : "Round complete!";
  render(`<section class="card ready stage-card">
    <small>Round ${stage + 1} · ${stages[stage][0]}</small>
    <h1>${title}</h1>
    <div class="stage-score"><strong>${score}</strong> / ${stageSize} correct</div>
    <div class="answer-map">${answers.slice(start).map((_, i) => {
      const right = correct(start + i);
      return `<button class="${right ? "hit" : "miss"}" data-peek="${start + i}" aria-pressed="false"
        aria-label="Question ${i+1}, ${right ? "correct" : "incorrect"}">${i+1}</button>`;
    }).join("")}</div>
    <p class="hint">Tap a number to check your answer.</p>
    <div class="recap" aria-live="polite"></div>
    <div class="up-next"><small>${next ? "Up next" : "All rounds complete"}</small>
      <h2>${next ? next[0] : "Your results are ready"}</h2>
      <p>${next ? next[1] : "See your total score, strongest skills and missed answers."}</p>
    </div>
    <button class="primary" data-action="continue" aria-describedby="stage-note">${next ? "Next Round" : "See My Results"} →</button>
    <p id="stage-note">Watch one short ad to ${next ? "start the next round" : "unlock your results"}.</p>
  </section>${restart()}`, "play checkpoint");
}

function peek(button) {
  const active = exam.querySelector('[data-peek][aria-pressed="true"]');
  active?.setAttribute("aria-pressed", "false");
  const recap = exam.querySelector(".recap");
  recap.replaceChildren();
  if (active === button) return;
  button.setAttribute("aria-pressed", "true");
  const i = Number(button.dataset.peek);
  const [prompt, choices, answer, why] = paper[i];
  recap.innerHTML = `<strong>${prompt}</strong>
    <p>${correct(i) ? "Correct!" : "You chose " + choices[answers[i]] + ". Correct answer:"} <b>${choices[answer]}</b></p>
    <p>${why}</p>`;
}

function markPaper() {
  render(
    `<section class="card ready marking">
    <div class="seal">${direct ? "🎣" : `
      <svg viewBox="0 0 32 32" width="38" height="38" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 7a4 4 0 0 0-8 0 5 5 0 0 0-3 8 5 5 0 0 0 2 8 4.5 4.5 0 0 0 9 1V7a4 4 0 0 1 8 0 5 5 0 0 1 3 8 5 5 0 0 1-2 8 4.5 4.5 0 0 1-9 1M8 7l1 3m15-3-1 3M7 23q0-4 4-4m14 4q0-4-4-4"/>
      </svg>`}
    </div>
    <small>${t("All done")}</small><h1>${t("Checking your answers…")}</h1>
    <div class="inset">
      <strong></strong>
      <div class="meter"><i></i></div>
      <span></span>
    </div>
  </section>`,
    "play checkpoint",
  );
  const panel = exam.querySelector(".marking");
  skillScores.length = 0;
  let checked = 0;
  function checkNext() {
    const skill = skillIndex(checked);
    skillScores[skill] = (skillScores[skill] || 0) + Number(correct(checked));
    panel.querySelector("strong").textContent = skills[skill];
    checked++;
    panel.querySelector(".meter i").style.width = (checked / total) * 100 + "%";
    panel.querySelector(".inset span").textContent = stages ? "" : t("Answers checked: %n/10", checked);
    if (checked < total) setTimeout(checkNext, 1800 / total);
    else setTimeout(resultAds ? ready : result, 500);
  }
  checkNext();
}

function ready() {
  const notice = resultAds === 1 ? t("Watch a short ad to see your results.")
    : resultAdsCompleted ? t("Watch one more short ad") : t("Watch two short ads");
  render(
    `<section class="card ready">
    <div class="seal">✓</div>
    <small>${resultAdsCompleted ? t("50% complete") : t("All 10 answered")}</small>
    <h1>${t("Your result is ready")}</h1>
    ${resultAdsCompleted ? '<div class="meter halfway"><i></i></div>' : ""}
    <div class="inset" id="result-note">${notice}${resultAds > 1 ? " " + t("See your score for each skill.") : ""}</div>
    <button class="primary" data-action="grade" aria-describedby="result-note">${resultAdsCompleted ? t("Watch Ad 2 of 2 →") : t("See My Results")}</button>
  </section>${restart()}`,
    "play checkpoint",
  );
}

function review(scroll = true) {
  const key = exam.querySelector(".key");
  key.innerHTML = `<small>${t("Answer review")}</small><h2>${t("Questions you missed")}</h2>
    ${paper
      .map(([prompt, choices, answer, why], i) =>
        correct(i)
          ? ""
          : `<section>
      <small>${i + 1}. ${skills[skillIndex(i)]}</small><h3>${prompt}</h3>
      ${direct ? illustration(paper[i], true) : ""}
      <p class="wrong">✕ ${t("Your answer:")} ${choices[answers[i]]}</p>
      <p class="right">✓ ${t("Correct answer:")} ${choices[answer]}</p>
      <p>${why}</p></section>`,
      )
      .join("")}`;
  if (scroll) key.scrollIntoView({ block: "start" });
}

function result() {
  const n = skillScores.reduce((sum, score) => sum + score, 0);
  const grade = ["F", "F", "F", "F", "F", "E", "D", "C", "B", "A", "A+"][Math.floor(n * 10 / total)];
  const pass = n * 10 >= 7 * total;
  const missed = paper.length - n;
  const key = missed && reviewAd
    ? `<section class="card key">
    <small>${t("Answer review")}</small>
    <h2>${missed === 1 ? t("One question to review") : t("%n questions to review", missed)}</h2>
    <p id="review-note">${t("Watch one short ad to see what you got wrong and why.")}</p>
    <button class="primary" data-action="key" aria-describedby="review-note">${t("Review My Mistakes →")}</button>
  </section>`
    : '<section class="card key"></section>';
  render(`<section class="card result ${pass ? "pass" : ""}">
    <div class="grade">${grade}<small>${t("Grade")}</small></div>
    <div><small>${t("Quiz score")}</small><h1>${pass ? t("Pass") : t("Not yet")}</h1>
    <p><strong>${stages ? `Correct answers: ${n}/${total}.` : t("Correct answers: %n/10.", n)}</strong> ${stages ? "Pass mark: 70%." : t("Pass mark: 7/10.")}</p></div>
  </section>
  <section class="card scores"><small>${t("Skill by skill")}</small><h2>${t("Your Scores")}</h2>
    ${skills.map((skill, i) => `<div>${skill}<b>${skillScores[i]}/${perSkill}</b></div>`).join("")}
  </section>
  ${missed ? key : `<section class="card"><h2>${t("Perfect score!")}</h2><p>${t("You got every question right.")}</p></section>`}
  <a href="${document.querySelector('header nav a[href$="/guides"]').pathname}" class="leave">${t("Explore the guides →")}</a>
  <button class="minor" data-action="restart">${t("Take the quiz again")}</button>`);
  if (!reviewAd && missed) review(false);
}

async function unlock(button) {
  pending = true;
  exam.querySelector(".entry-status")?.remove();
  const action = button.dataset.action;
  const original = button.textContent;
  const requestAds = canRequestAds();
  let outcome;
  try {
    if (!requestAds) outcome = "unavailable";
    else {
      if (modal) {
        modal.querySelector("h2").textContent = action === "grade" && resultAds > 1
          ? t("Loading ad %n of 2…", resultAdsCompleted + 1)
          : t("Loading ad…");
        modal.showModal();
      } else {
        button.disabled = true;
        button.textContent = t("Loading..");
      }
      const { reward } = await import("./reward.js?v=14");
      outcome = await reward(
        modal,
        action === "start" || (direct && action === "grade") ? trackFirstStart : undefined,
        { requireClose: true, adUnit: exam.dataset.adUnit },
      );
    }
  } catch (error) {
    console.warn("[RewardedAd] Could not load ad.", error);
    outcome = !window.googletag || !modal || modal.open ? "unavailable" : "cancelled";
  } finally {
    if (modal?.open) modal.close();
    if (!modal) {
      button.textContent = original;
      button.disabled = false;
    }
    pending = false;
  }

  if (entry && requestAds && outcome !== "granted") {
    const message = document.createElement("p");
    message.className = "entry-status";
    message.setAttribute("role", "status");
    message.textContent = outcome === "cancelled" ? entry.cancelled : entry.unavailable;
    button.after(message);
    return;
  }
  if (outcome === "cancelled") return;
  if (action === "start" || action === "continue") {
    if (stages) saveAttempt();
    if (answers.length === total) markPaper();
    else question();
  }
  else if (action === "key") review();
  else if (outcome === "unavailable" || ++resultAdsCompleted === resultAds) result();
  else ready();
}

exam.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled || pending) return;
  const { action, choice } = button.dataset;
  if (button.dataset.peek !== undefined) peek(button);
  else if (["start", "grade", "key", "continue"].includes(action)) unlock(button);
  else if (action === "restart") {
    if (stages) history.replaceState({ ...history.state, intelligence: null }, "");
    selectedChoice = null;
    answers.length = 0;
    trackedStart = false;
    resultAdsCompleted = 0;
    if (direct) question();
    else {
      render(landing, "landing");
    }
  } else if (direct && action === "next" && selectedChoice !== null) {
    answers.push(selectedChoice);
    selectedChoice = null;
    if (answers.length === total) {
      markPaper();
    } else question();
  } else if (choice !== undefined) {
    showChoice(button);
    if (direct) {
      selectedChoice = Number(choice);
      return;
    }
    pending = true;
    answers.push(Number(choice));
    setTimeout(() => {
      const atCheckpoint = stages && answers.length % stageSize === 0;
      if (stages) saveAttempt(atCheckpoint);
      if (atCheckpoint) checkpoint();
      else if (answers.length === total) markPaper();
      else question();
      pending = false;
    }, 300);
  }
});

window.translateQuiz = (next, target) => {
  if (pending || exam.querySelector(".marking")) return;
  const copy = next.querySelector("#quiz-copy");
  if (!copy) return;
  if (JSON.parse(copy.textContent).questions.length !== total) {
    location.assign(target);
    return;
  }
  ({ skills, questions: paper, labels, entry } = JSON.parse(copy.textContent));

  landing = next.querySelector("#exam").innerHTML;
  document.documentElement.lang = next.documentElement.lang;
  document.title = next.title;
  for (const sel of [
    "header",
    "footer",
    "#about",
    "#quiz-copy",
    "link[rel=canonical]",
    "meta[name=description]",
  ]) {
    document.querySelector(sel).replaceWith(next.querySelector(sel));
  }
  history.replaceState(history.state, "", target);
  if (exam.classList.contains("landing")) {
    render(landing, "landing");
  } else if (answers.length < total) {
    if (!direct) exam.replaceChildren();
    question(true);
  } else if (exam.querySelector(".result")) {
    const reviewed = !!exam.querySelector(".key section");
    result();
    if (reviewed && reviewAd) review();
  } else ready();
};

// Store choices and checkpoint status in this history entry. A fresh link starts a fresh test.
function saveAttempt(atCheckpoint = false) {
  try {
    history.scrollRestoration = "manual";
    history.replaceState({ ...history.state, intelligence: { version: 2, choices: answers.join(""), atCheckpoint } }, "");
  } catch {
    // The in-page quiz still works if this browser disallows history writes.
  }
}

async function resumeAttempt() {
  try {
    const attempt = history.state?.intelligence;
    if (attempt?.version !== 2) return;
    const saved = attempt.choices;
    if (typeof saved !== "string" || saved.length > total || !/^[0-3]*$/.test(saved)) return;
    // The inline face can still be decoding when the deferred script runs.
    await document.fonts?.load("900 24px Fraunces").catch(() => {});
    answers.push(...Array.from(saved, Number));
    trackedStart = true;
    if (attempt.atCheckpoint && saved.length && !(saved.length % stageSize)) checkpoint();
    else if (answers.length === total) markPaper();
    else question();
  } finally {
    document.documentElement.classList.remove("resuming");
  }
}
if (stages) resumeAttempt();
