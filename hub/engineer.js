"use strict";
const { questions, skills } = JSON.parse(document.querySelector("#quiz-copy").textContent);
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
  entry.querySelector("#question-number").textContent = "Question " + n;
  entry.querySelector("#beach-title").textContent = prompt;
  note.textContent = n === questions.length
    ? "Choose an answer to watch a short ad and see your results."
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
        tracked = true;
        save();
        window.initMetaPixel();
        window.fbq("trackCustom", "QuizStart");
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
    button.querySelector("span").textContent = "Loading…";
    const outcome = await requestAd();
    if (outcome === "cancelled") {
      showQuestion();
      statusText.textContent = "Ad closed early. Choose an answer to try again.";
      return;
    }
    entry.classList.add("next-loading");
    statusText.textContent = n === questions.length ? "Calculating your results…" : "Next question…";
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
      <small>Question ${i + 1}</small><h3>${prompt}</h3>
      <p>Your answer: ${options[answers[i]]}</p>
      <p class="right">Correct answer: ${options[correct]}</p><p>${why}</p>
    </section>`);
  });
  const score = questions.length - missed.length;
  exam.className = "play";
  exam.innerHTML = `<section class="card result">
    <small>${score >= questions.length * .7 ? "Pass" : "Not yet"} · Pass mark 70%</small>
    <h1>${score} / ${questions.length}</h1>
  </section>
  <section class="card scores"><h2>Your scores</h2>
    ${skills.map((name, i) => `<div>${name}<b>${scores[i]}/${groupSize}</b></div>`).join("")}
  </section>
  <button class="minor" data-action="restart">Try again</button>
  <section class="card key"><h2>${missed.length ? "Answers to review" : "Perfect score!"}</h2>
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

buttons.forEach((button, i) => button.onclick = () => selectAnswer(i));
if (answers.length === questions.length) showResults();
else if (answers.length) showQuestion();
document.documentElement.classList.remove("resuming");
