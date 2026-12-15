"use strict";
const liveAds = ["therainbowhub.com", "www.therainbowhub.com"].includes(location.hostname);

const skills = ["Deduction", "Quantitative reasoning", "Critical reading", "Data analysis", "Decision making"];
// Each pair tests one skill. The answer index starts at zero.
const paper = [
  ["Every paper sent for review has an abstract. This paper has an abstract. What follows?",
    ["It was sent for review", "It passed review", "It may or may not have been sent", "It was never sent"], 2,
    "An abstract is required for review. A writer can also prepare one before submitting anything."],
  ["Exactly one of three files is missing. Ana says “It’s A.” Ben says “It’s not B.” Only one is right. Which file is missing?",
    ["File A", "File B", "File C", "There is not enough information"], 2,
    "If A is missing, both are right. If B is missing, both are wrong. Only C makes Ben right and Ana wrong."],
  ["A grant is cut by 25%. Approximately what increase would restore its original value?",
    ["25%", "33.33%", "50%", "75%"], 1,
    "A grant of 100 falls to 75. Restoring 25 means adding one third of 75."],
  ["One printer takes 6 hours to print a set of notes. Another takes 3 hours. If they split the work efficiently, how long do they need?",
    ["1½ hours", "3 hours", "4½ hours", "2 hours"], 3,
    "In an hour they can print one sixth plus one third of the set. That is half the job per hour."],
  ["A report says, “The trial found no convincing evidence of a benefit.” Which summary is most accurate?",
    ["The benefit remains unproven", "The treatment never works", "The treatment caused harm", "The trial proved there was no effect"], 0,
    "The authors describe the limits of their evidence. They have not ruled out every possible benefit."],
  ["“The library should stay open later because its seats are full at closing time.” Which fact most weakens that argument?",
    ["The building has three floors", "Most readers arrive after lunch", "The library owns more books this year", "Most seated visitors are waiting for the bus that leaves at closing"], 3,
    "Full seats do not necessarily mean demand for more study time. The bus schedule offers another reason the room fills up."],
  ["Seminar A passed 18 of 20 students. Seminar B passed 72 of 90. What percentage passed overall?",
    ["80%", "About 82%", "85%", "90%"], 1,
    "Combine the counts before dividing: 90 of 110 passed, or about 81.8%. A simple average gives the smaller seminar too much weight."],
  ["A journal doubled its submissions but accepted 50% more papers. Its original acceptance rate was 20%. What is it now?",
    ["15%", "10%", "25%", "30%"], 0,
    "Start with 20 accepted out of 100. The new figures are 30 out of 200, which is 15%."],
  ["Four talks run in a row. Law is directly before Art. Maths is after Art. History cannot be first. Which talk must be first?",
    ["History", "Art", "Law", "Maths"], 2,
    "Art needs Law before it, and Maths needs Art. Since History cannot lead, Law has to open."],
  ["You have 10 hours. Projects A, B and C take 6, 5 and 4 hours and earn 11, 10 and 8 points respectively. Which choice earns the most within budget?",
    ["A and B", "A and C", "B and C", "A alone"], 1,
    "A and B take 11 hours. A and C fit exactly and earn 19 points, one more than B and C."]
];

const exam = document.querySelector("#exam");
const modal = document.querySelector("dialog");
const landing = exam.innerHTML;
const answers = [];
const correct = i => answers[i] === paper[i][2];
let score = 0;
const restart = '<button class="minor" data-action="restart">Restart the test</button>';
let pending = false;

function render(html, screen = "play") {
  exam.className = screen;
  exam.innerHTML = html;
  window.scrollTo(0, 0);
  const title = exam.querySelector("h1");
  title.tabIndex = -1;
  title.focus({preventScroll: true});
}

function question() {
  const n = answers.length;
  const [prompt, choices] = paper[n];
  render(`<div class="progress">
    <strong>The Harvard Challenge</strong><b>${n + 1}/10</b>
    <div class="dots" aria-hidden="true">${paper.map((_, i) => `<i class="${i < n ? "past" : i === n ? "current" : ""}"></i>`).join("")}</div>
  </div>
  <section class="card question">
    <span class="tag">${skills[Math.floor(n / 2)]}</span>
    <h1>${prompt}</h1>
    ${choices.map((choice, i) => `<button data-choice="${i}"><b>${"ABCD"[i]}</b>${choice}</button>`).join("")}
  </section>${restart}`);
}

function markPaper() {
  render(`<section class="card ready marking">
    <div class="seal" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="38" height="38" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 7a4 4 0 0 0-8 0 5 5 0 0 0-3 8 5 5 0 0 0 2 8 4.5 4.5 0 0 0 9 1V7a4 4 0 0 1 8 0 5 5 0 0 1 3 8 5 5 0 0 1-2 8 4.5 4.5 0 0 1-9 1M8 7l1 3m15-3-1 3M7 23q0-4 4-4m14 4q0-4-4-4"/>
      </svg>
    </div>
    <small>Pens down</small><h1>Marking your test…</h1>
    <div class="inset">
      <div class="topics"><span>Logic</span><span>Maths</span><span>Reading</span></div>
      <div class="meter" role="progressbar" aria-label="Answers checked" aria-valuemax="${paper.length}" aria-valuenow="0"><i></i></div>
      Checking your ten answers against the answer key.
    </div>
  </section>`);
  const meter = exam.querySelector(".meter");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  score = 0;
  let checked = 0;
  function checkNext() {
    if (correct(checked)) score++;
    checked++;
    meter.setAttribute("aria-valuenow", checked);
    meter.firstElementChild.style.width = (checked / paper.length * 100) + "%";
    if (checked < paper.length) setTimeout(checkNext, reduced ? 0 : 180);
    else setTimeout(ready, reduced ? 250 : 500);
  }
  requestAnimationFrame(checkNext);
}

function ready() {
  render(`<section class="card ready">
    <div class="seal" aria-hidden="true">✓</div>
    <small>All 10 answered</small><h1>Your result is ready</h1>
    <div class="inset"><small>Pass mark: 7 out of 10</small>Find out how you did in each skill and see your grade.</div>
    <button class="primary" data-action="grade">See My Result &nbsp; ›</button>
    <p>Watch a short ad to reveal your result.</p>
  </section>`);
}

function result(open = false) {
  const n = score;
  const grade = ["F","F","F","F","F","E","D","C","B","A","A+"][n];
  const pass = n >= 7;
  const key = open ? `<section class="card key">
    <small>Answer key</small><h2>${n === 10 ? "A perfect paper!" : (10-n) + " to review"}</h2>
    ${paper.map(([prompt, choices, answer, why], i) => `<section>
      <small>${i+1}. ${skills[Math.floor(i/2)]}</small><h3>${prompt}</h3>
      ${correct(i) ? "" : `<p class="wrong">✕ Your answer: ${choices[answers[i]]}</p>`}
      <p class="right">✓ ${correct(i) ? "Your answer" : "Correct answer"}: ${choices[answer]}</p>
      <p>${why}</p></section>`).join("")}
  </section>` : `<h2>What next?</h2>
    <section class="card key"><div class="callout"><small>Answer key</small>
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2.4" fill="none"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
    <h3>${n === 10 ? "Explore every solution" : "See the " + (10-n) + " you missed"}</h3></div>
    <button class="primary" data-action="key">See the Answer Key</button>
    <p>Watch a short ad for all ten explanations.</p></section>`;
  render(`<section class="card result ${pass ? "pass" : ""}">
    <div class="grade">${grade}<small>Grade</small></div>
    <div><small>Your test result</small><h1>${pass ? "Pass" : "Not yet"}</h1>
    <p><strong>${n} out of 10 correct.</strong> Pass mark: 7/10.</p></div>
  </section>${key}
  <section class="card scores"><small>Skill by skill</small><h2>Your Scores</h2>
    ${skills.map((skill,i) => `<div>${skill}<b>${Number(correct(i*2)) + Number(correct(i*2+1))}/2</b></div>`).join("")}
  </section>
  <button class="minor" data-action="restart">Take the test again</button>`);
}

async function unlock(step) {
  pending = true;
  const message = modal.querySelector("h2");
  const form = modal.querySelector("form");
  document.querySelector("#ad-error")?.remove();
  message.textContent = {start:"Preparing your test…",grade:"Marking your paper…",key:"Opening the answer key…"}[step];
  modal.returnValue = "";
  form.hidden = true;
  modal.showModal();
  let earned = false;
  try {
    if (!liveAds) {
      message.textContent = "Demo ad";
      form.hidden = false;
      form.querySelector("button").focus();
      await new Promise(resolve => modal.addEventListener("close", resolve, {once:true}));
      earned = modal.returnValue === "grant";
    } else {
      const {reward} = await import("./reward.js");
      if (modal.open) earned = await reward(modal);
    }
    if (earned) {
      modal.close();
      if (step === "start") question();
      else result(step === "key");
    }
  } catch {
    modal.close();
    let status = document.querySelector("#ad-error");
    if (!status) {
      status = document.createElement("p");
      status.id = "ad-error";
      status.setAttribute("role", "status");
      exam.querySelector("[data-action=" + step + "]").after(status);
    }
    status.textContent = "No ad available right now. Please try again.";
  } finally {
    pending = false;
  }
}

exam.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || pending) return;
  const {action, choice} = button.dataset;
  if (action === "restart") {
    answers.length = 0;
    render(landing, "landing");
  } else if (choice !== undefined) {
    pending = true;
    answers.push(Number(choice));
    button.classList.add("picked");
    button.querySelector("b").textContent = "✦";
    exam.querySelectorAll("button").forEach(el => el.disabled = true);
    setTimeout(() => {
      pending = false;
      if (answers.length < paper.length) question();
      else markPaper();
    }, 450);
  } else if (action) unlock(action);
});
