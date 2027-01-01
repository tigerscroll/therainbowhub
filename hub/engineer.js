"use strict";
const { questions, skills, labels } = JSON.parse(document.querySelector("#quiz-copy").textContent);
const exam = document.querySelector("#exam");
const entry = exam.querySelector("#beach-entry");
const buttons = [...entry.querySelectorAll("[data-open]")];
const statusText = entry.querySelector("[role=status]");
const note = entry.querySelector("#beach-note");
const openingNote = note.textContent;
const saved = history.state?.engineer;
const resume = saved?.version === 3 && typeof saved.choices === "string"
  && saved.choices.length <= questions.length && /^[01]*$/.test(saved.choices);
const answers = resume ? Array.from(saved.choices, Number) : [];
let tracked = resume && saved.tracked === true;
let busy = false;

function save() {
  try {
    history.scrollRestoration = "manual";
    history.replaceState({ ...history.state, engineer: { version: 3, choices: answers.join(""), tracked } }, "");
  } catch { /* The challenge can still run without tab history. */ }
}

function needsAd(n) {
  return n === 1 || n % 10 === 0;
}

function showQuestion() {
  const n = answers.length + 1;
  const [prompt, options] = questions[n - 1];
  entry.classList.toggle("first", n === 1);
  entry.classList.toggle("long", prompt.length > 120);
  entry.querySelector("#question-number").textContent = labels.number + " " + n;
  entry.querySelector("#beach-title").textContent = prompt;
  note.textContent = n === questions.length
    ? labels.final
    : needsAd(n) ? openingNote : "";
  statusText.textContent = "";
  buttons.forEach((button, i) => {
    button.querySelector("span").textContent = options[i];
    button.classList.remove("chosen");
    button.disabled = false;
  });
  entry.classList.remove("next-loading");
  busy = false;
}

async function requestAd() {
  if (!window.googletag && !/^(www\.)?therainbowhub\.com$/.test(location.hostname)) return "unavailable";
  try {
    const { reward } = await import("./reward.js?v=16");
    return await reward(null, {
      requireClose: true,
      onVisible() {
        entry.classList.add("ad-visible");
        if (tracked || answers.length) return;
        window.initMetaPixel();
        window.fbq("trackCustom", "QuizStart");
        tracked = true;
        save();
        console.log("[QuizStart] Opening ad started; Meta event queued.");
      },
    });
  } catch (error) {
    console.warn("Ad unavailable", error);
    return "unavailable";
  } finally {
    entry.classList.remove("ad-visible");
  }
}

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function selectAnswer(index) {
  if (busy) return;
  busy = true;
  const n = answers.length + 1;
  statusText.textContent = "";
  for (const button of buttons) button.disabled = true;
  const button = buttons[index];
  button.classList.add("chosen");
  if (needsAd(n)) {
    button.querySelector("span").textContent = labels.loading;
    const outcome = await requestAd();
    if (outcome === "cancelled") {
      showQuestion();
      statusText.textContent = labels.cancelled;
      return;
    }
    entry.classList.add("next-loading");
    statusText.textContent = n === questions.length ? labels.calculating : labels.next;
    await pause(280);
  } else {
    await pause(180);
  }
  answers.push(index);
  save();
  window.scrollTo({ top: 0, behavior: "instant" });
  if (n === questions.length) return showResults();
  showQuestion();
}

function showResults() {
  const scores = skills.map(() => 0);
  const missed = [];
  const groupSize = questions.length / skills.length;
  questions.forEach(([prompt, options, correct, why], i) => {
    if (answers[i] === correct) scores[Math.floor(i / groupSize)]++;
    else missed.push(`<section>
      <small>${labels.number} ${i + 1}</small><h3>${prompt}</h3>
      <p>${labels.answer}: ${options[answers[i]]}</p>
      <p class="right">${labels.correct}: ${options[correct]}</p><p>${why}</p>
    </section>`);
  });
  const score = questions.length - missed.length;
  exam.className = "play";
  exam.innerHTML = `<section class="card result">
    <small>${score >= questions.length * .7 ? labels.pass : labels.retry} · ${labels.threshold}</small>
    <h1 dir="ltr">${score} / ${questions.length}</h1>
  </section>
  <section class="card scores"><h2>${labels.scores}</h2>
    ${skills.map((name, i) => `<div>${name}<b dir="ltr">${scores[i]}/${groupSize}</b></div>`).join("")}
  </section>
  <button class="minor" data-action="restart">${labels.again}</button>
  <section class="card key"><h2>${missed.length ? labels.review : labels.perfect}</h2>
    ${missed.join("")}
  </section>`;
  exam.querySelector("[data-action=restart]").onclick = () => {
    answers.length = 0;
    tracked = false;
    save();
    exam.className = "landing";
    exam.replaceChildren(entry);
    showQuestion();
    window.scrollTo(0, 0);
  };
}

// Same-origin language routes share the question order and attempt state.
window.translateQuiz = (next, target) => {
  if (busy || !next.querySelector("[data-engineering]")) return;
  save();
  history.replaceState(history.state, "", target);
  location.reload();
};
buttons.forEach((button, i) => button.onclick = () => selectAnswer(i));
if (answers.length === questions.length) showResults();
else if (answers.length) showQuestion();
document.documentElement.classList.remove("resuming");
