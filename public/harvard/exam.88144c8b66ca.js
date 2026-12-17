"use strict";

const skills = ["Deduction", "Quantitative reasoning", "Critical reading", "Data analysis", "Decision making"];
// Each pair tests one skill. The answer index starts at zero.
const paper = [
  ["Maya finished ahead of Leo but behind Sam. Jo finished behind Leo. Who came second?",
    ["Sam", "Leo", "Maya", "Jo"], 2,
    "Write the names from first to last. “Behind Sam” puts Sam before Maya, and “ahead of Leo” puts Leo after her. Add Jo at the end and you get Sam, Maya, Leo, Jo. Only Sam finished ahead of Maya."],
  ["A key is in one of three boxes: A, B or C. Ana says it’s in box A. Ben says it’s not in box B. Only one of them is right. Where’s the key?",
    ["Box A", "Box B", "Box C", "There isn’t enough information"], 2,
    "Test each box against both statements. If the key is in A, Ana and Ben are both right. If it’s in B, they’re both wrong. In C, Ana is wrong and Ben is right. Only C meets the condition that exactly one person is right."],
  ["A shop cuts a price by 25%. Roughly how much must it raise the new price to get back to the original?",
    ["25%", "33.33%", "50%", "75%"], 1,
    "Start with 100. After the discount, the price is 75. To restore the missing 25, divide 25 by the new price, 75. That gives one third, or about 33.33%. A 25% increase would only bring the price to 93.75."],
  ["A clock loses 5 minutes every hour. You set it correctly at noon. What will it show at 6 pm that day?",
    ["5:55 pm", "6:30 pm", "5:25 pm", "5:30 pm"], 3,
    "Six hours pass between noon and 6 pm. The clock falls behind by 6 × 5 = 30 minutes. Subtract those 30 minutes from the actual time to get 5:30 pm. Adding them would describe a clock that runs fast."],
  ["A sign reads “Free entry for children under 12 when accompanied by an adult.” Who definitely qualifies?",
    ["An 11-year-old with an adult", "A 12-year-old with an adult", "A 10-year-old visiting alone", "A 13-year-old with a parent"], 0,
    "Check the age first. “Under 12” rules out both the 12-year-old and the 13-year-old. The 10-year-old meets the age limit but is alone. Only the 11-year-old with an adult meets both conditions."],
  ["A café sells twice as many cold drinks after changing its menu. What makes it hardest to credit the menu alone?",
    ["The chairs stayed the same", "The café sells coffee too", "The new menu has larger print", "A heatwave began the same day"], 3,
    "A heatwave gives customers a reason to buy cold drinks even if the menu stays the same. To investigate the menu’s effect, compare sales on days with similar temperatures before and after the change."],
  ["A team wins 9 of its first 10 games and 6 of its next 10. What percentage of all 20 games did it win?",
    ["60%", "75%", "80%", "90%"], 1,
    "Add the wins from both sets of games: 9 + 6 = 15. Divide by all 20 games, not just the first ten. The fraction 15/20 simplifies to 3/4, which is 75%."],
  ["Which bus route has the highest share of on-time trips?",
    ["Route A: 18 out of 20", "Route B: 42 out of 50", "Route C: 8 out of 10", "Route D: 87 out of 100"], 0,
    "Divide each on-time count by the total trips on that route. A scores 90%, B scores 84%, C scores 80% and D scores 87%. Route D has the most on-time trips, but route A has the highest proportion."],
  ["You need to catch a 9:00 train. The walk takes 18 minutes and you want to arrive at least 10 minutes early. When’s the latest you can leave?",
    ["8:42", "8:28", "8:32", "8:40"], 2,
    "Work backwards from 9:00. Allowing ten minutes at the station gives an arrival deadline of 8:50. Subtract the 18-minute walk to get 8:32. Leaving at 8:28 would also work, but the question asks for the latest time."],
  ["You need 23 seats. Each small table seats 4 and each large one seats 6. Which option gives everyone a seat with the fewest tables?",
    ["3 large and 1 small", "4 large", "6 small", "2 large and 2 small"], 1,
    "Even three large tables seat only 18, so you need at least four tables. Four large tables give you 24 seats. Replacing one with a small table leaves only 22. Six small tables would seat everyone but use two more tables than necessary."]
];

const exam = document.querySelector("#exam");
const modal = document.querySelector("dialog");
const landing = exam.innerHTML;
// History state survives a reload without exposing answers in the URL.
const saved = history.state?.harvardAnswers;
const answers = Array.isArray(saved) && saved.length <= paper.length &&
  saved.every((choice, i) => Number.isInteger(choice) && choice >= 0 && choice < paper[i][1].length)
  ? saved : [];
history.scrollRestoration = "manual";
const correct = i => answers[i] === paper[i][2];
let score = 0;
let resultAdsCompleted = 0;
const restart = '<button class="minor" data-action="restart">Restart the test</button>';
let pending = false;

function render(html, screen = "play") {
  exam.className = screen;
  exam.innerHTML = html;
  window.scrollTo(0, 0);
}

function question() {
  const n = answers.length;
  const [prompt, choices] = paper[n];
  render(`<div class="progress">
    <strong>The University Challenge</strong><b>${n + 1}/10</b>
    <div class="dots">${paper.map((_, i) => `<i class="${i < n ? "past" : i === n ? "current" : ""}"></i>`).join("")}</div>
  </div>
  <section class="card question">
    <span class="tag">${skills[Math.floor(n / 2)]}</span>
    <h1>${prompt}</h1>
    ${choices.map((choice, i) => `<button data-choice="${i}"><b>${"ABCD"[i]}</b>${choice}</button>`).join("")}
  </section>${restart}`);
}

function markPaper() {
  resultAdsCompleted = 0;
  render(`<section class="card ready marking">
    <div class="seal">
      <svg viewBox="0 0 32 32" width="38" height="38" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 7a4 4 0 0 0-8 0 5 5 0 0 0-3 8 5 5 0 0 0 2 8 4.5 4.5 0 0 0 9 1V7a4 4 0 0 1 8 0 5 5 0 0 1 3 8 5 5 0 0 1-2 8 4.5 4.5 0 0 1-9 1M8 7l1 3m15-3-1 3M7 23q0-4 4-4m14 4q0-4-4-4"/>
      </svg>
    </div>
    <small>Pens down</small><h1>Marking your test…</h1>
    <div class="inset">
      <div class="topics"><span>Logic</span><span>Maths</span><span>Reading</span></div>
      <div class="meter"><i></i></div>
      Checking your ten answers against the answer key.
    </div>
  </section>`);
  const meter = exam.querySelector(".meter");
  score = 0;
  let checked = 0;
  function checkNext() {
    if (correct(checked)) score++;
    checked++;
    meter.firstElementChild.style.width = (checked / paper.length * 100) + "%";
    if (checked < paper.length) setTimeout(checkNext, 180);
    else setTimeout(ready, 500);
  }
  requestAnimationFrame(checkNext);
}

function ready() {
  render(`<section class="card ready unlock-card">
    <div class="seal">✓</div>
    <small>${resultAdsCompleted ? "1 of 2 ads complete" : "All 10 answered"}</small><h1>Your result is ready</h1>
    <div class="inset"><small>Pass mark: 7 out of 10</small>Find out how you did in each skill and see your grade.</div>
    <button class="primary" data-action="grade" aria-describedby="result-note">${resultAdsCompleted ? "Watch Ad 2 of 2" : "See My Result"} &nbsp; ›</button>
    <p id="result-note">${resultAdsCompleted ? "Watch one more short ad" : "Step 1 of 2 · Watch one short ad per step"} to reveal your result.</p>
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
    <svg width="28" height="28" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" fill="none"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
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
  document.querySelector("#ad-error")?.remove();
  message.textContent = step === "key" ? "Opening the answer key…" :
    resultAdsCompleted ? "Loading ad 2 of 2…" : "Loading ad…";
  modal.showModal();
  try {
    const {reward} = await import("./reward.js?v=3");
    if (!modal.open || !await reward(modal)) return;
    if (step === "grade") {
      resultAdsCompleted++;
      if (resultAdsCompleted === 2) result();
      else ready();
    } else if (step === "key") result(true);
  } catch {
    modal.close();
    let status = document.querySelector("#ad-error");
    if (!status) {
      status = document.createElement("p");
      status.id = "ad-error";
      exam.querySelector("[data-action=" + step + "]").after(status);
    }
    status.textContent = "No ad available right now. Please try again.";
  } finally {
    pending = false;
  }
}

exam.addEventListener("click", event => {
  const button = event.target.closest("button") ?? event.target.closest(".unlock-card")?.querySelector("button");
  if (!button || pending) return;
  const {action, choice} = button.dataset;
  if (action === "start") {
    question();
  } else if (action === "restart") {
    answers.length = 0;
    history.replaceState({...history.state, harvardAnswers: null}, "");
    render(landing, "landing");
  } else if (choice !== undefined) {
    pending = true;
    answers.push(Number(choice));
    button.classList.add("picked");
    button.querySelector("b").textContent = "✦";
    exam.querySelectorAll("button").forEach(el => el.disabled = true);
    history.replaceState({...history.state, harvardAnswers: answers}, "");
    setTimeout(() => location.reload(), 450);
  } else if (action === "grade" || action === "key") unlock(action);
});

if (answers.length === paper.length) markPaper();
else if (answers.length) question();
document.documentElement.classList.remove("resuming-exam");
