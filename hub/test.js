"use strict";
let {
  skills,
  questions: paper,
  labels,
  entry,
} = JSON.parse(document.getElementById("quiz-copy").textContent);
function t(key, n) {
  return (labels[key] ?? key).replace("%n", n);
}
const total = paper.length;
const skillIndex = (i) => Math.floor(i / 2);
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

// Only the NASA quiz gates both ads at entry. Keep partial progress until play begins.
const halfwayKey = "hub:nasa:halfway";
let halfway = false;
if (entry) {
  try { halfway = sessionStorage.getItem(halfwayKey) === "1"; } catch {}
  if (halfway) {
    trackedStart = true;
    showHalfway();
  }
}

function showHalfway() {
  const label = exam.querySelector(".subtitle");
  label.textContent = entry.halfway;
  label.insertAdjacentHTML("afterend", '<div class="meter halfway" aria-hidden="true"><i></i></div>');
  exam.querySelector(".start").textContent = entry.next;
  window.scrollTo(0, 0);
}

function advanceEntry(outcome) {
  if (outcome !== "granted") {
    const message = document.createElement("p");
    message.className = "entry-status";
    message.setAttribute("role", "status");
    message.textContent = outcome === "cancelled" ? entry.cancelled : entry.unavailable;
    exam.querySelector(".cover").append(message);
    return;
  }
  halfway = !halfway;
  try {
    if (halfway) sessionStorage.setItem(halfwayKey, "1");
    else sessionStorage.removeItem(halfwayKey);
  } catch { /* In-memory progress still works without storage. */ }
  if (halfway) showHalfway();
  else question();
}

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

function question(translating = false) {
  const n = answers.length;
  exam.querySelector('[data-action="next"]')?.remove();
  if (translating && direct) {
    exam.querySelector(".progress strong").textContent = t("Your Progress");
    exam.querySelector(".minor").textContent = t("Restart the quiz");
  } else if (!n || !exam.querySelector(".question")) {
    render(
      `<section class="question">
      <div class="progress">
        <strong>${t("Your Progress")}</strong><span><span class="counter"></span> / ${total}</span>
        <div class="dots"></div>
      </div>
      <div class="card prompt"></div>
      <div class="choices"></div>
    </section>${restart()}`,
      "play testing",
    );
  }
  const [prompt, choices] = paper[n];
  exam.querySelector(".counter").textContent = t("Question %n", n + 1);
  exam.querySelector(".dots").innerHTML = paper
    .map(
      (_, i) => `<i class="${i < n ? "past" : i === n ? "current" : ""}"></i>`,
    )
    .join("");
  exam.querySelector(".prompt").innerHTML = `
    <span class="tag">${skills[skillIndex(n)]}</span>
    <h1>${prompt}</h1>`;
  exam.querySelector(".choices").innerHTML = choices
    .map(
      (choice, i) =>
        `<button data-choice="${i}"><b>${"ABCD"[i]}</b>${choice}</button>`,
    )
    .join("");
  if (direct && !translating) {
    if (n) window.fishingAds?.advance();
    else window.fishingAds?.start();
  }
  if (selectedChoice !== null) showChoice(exam.querySelector(`[data-choice="${selectedChoice}"]`));
  else if (n) slideToQuestion();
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
    panel.querySelector(".inset span").textContent = t(
      "Answers checked: %n/10",
      checked,
    );
    if (checked < total) setTimeout(checkNext, 180);
    else setTimeout(entry ? result : ready, 500);
  }
  checkNext();
}

function ready() {
  render(
    `<section class="card ready">
    <div class="seal">✓</div>
    <small>${resultAdsCompleted ? t("50% complete") : t("All 10 answered")}</small>
    <h1>${t("Your result is ready")}</h1>
    ${resultAdsCompleted ? '<div class="meter halfway"><i></i></div>' : ""}
    <div class="inset" id="result-note">${resultAdsCompleted ? t("Watch one more short ad") : t("Watch two short ads")} ${t("See your score for each skill.")}</div>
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
      <small>${i + 1}. ${skills[Math.floor(i / 2)]}</small><h3>${prompt}</h3>
      <p class="wrong">✕ ${t("Your answer:")} ${choices[answers[i]]}</p>
      <p class="right">✓ ${t("Correct answer:")} ${choices[answer]}</p>
      <p>${why}</p></section>`,
      )
      .join("")}`;
  if (scroll) key.scrollIntoView({ block: "start" });
}

function result() {
  const n = skillScores.reduce((sum, score) => sum + score, 0);
  const grade = ["F", "F", "F", "F", "F", "E", "D", "C", "B", "A", "A+"][n];
  const pass = n >= 7;
  const missed = paper.length - n;
  const key = missed && !entry && !direct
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
    <p><strong>${t("Correct answers: %n/10.", n)}</strong> ${t("Pass mark: 7/10.")}</p></div>
  </section>
  <section class="card scores"><small>${t("Skill by skill")}</small><h2>${t("Your Scores")}</h2>
    ${skills.map((skill, i) => `<div>${skill}<b>${skillScores[i]}/2</b></div>`).join("")}
  </section>
  ${missed ? key : `<section class="card"><h2>${t("Perfect score!")}</h2><p>${t("You got every question right.")}</p></section>`}
  <a href="${document.querySelector('header nav a[href$="/guides"]').pathname}" class="leave">${t("Explore the guides →")}</a>
  <button class="minor" data-action="restart">${t("Take the quiz again")}</button>`);
  if ((direct || entry) && missed) review(false);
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
        modal.querySelector("h2").textContent = action === "grade"
          ? t("Loading ad %n of 2…", resultAdsCompleted + 1)
          : t("Loading ad…");
        modal.showModal();
      } else {
        button.disabled = true;
        button.textContent = t("Loading..");
      }
      const { reward } = await import("./reward.js?v=13");
      outcome = await reward(
        modal,
        action === "start" || (direct && action === "grade") ? trackFirstStart : undefined,
        { requireClose: direct || !!entry },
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

  if (entry && requestAds) return advanceEntry(outcome);
  if (outcome === "cancelled") return;
  if (action === "start") question();
  else if (action === "key") review();
  else if (outcome === "unavailable" || ++resultAdsCompleted === 2) result();
  else ready();
}

exam.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled || pending) return;
  const { action, choice } = button.dataset;
  if (["start", "grade", "key"].includes(action)) unlock(button);
  else if (action === "restart") {
    if (direct) window.fishingAds?.clear();
    selectedChoice = null;
    answers.length = 0;
    trackedStart = false;
    resultAdsCompleted = 0;
    if (direct) question();
    else render(landing, "landing");
  } else if (direct && action === "next" && selectedChoice !== null) {
    answers.push(selectedChoice);
    selectedChoice = null;
    if (answers.length === total) {
      window.fishingAds?.clear();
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
      if (answers.length === total) markPaper();
      else question();
      pending = false;
    }, 300);
  }
});

window.translateQuiz = (next, target) => {
  if (pending || exam.querySelector(".marking")) return;
  const copy = next.querySelector("#quiz-copy");
  if (!copy) return;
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
    if (halfway) showHalfway();
  } else if (answers.length < total) {
    if (!direct) exam.replaceChildren();
    question(true);
  } else if (exam.querySelector(".result")) {
    const reviewed = !!exam.querySelector(".key section");
    result();
    if (reviewed && !direct && !entry) review();
  } else ready();
};
