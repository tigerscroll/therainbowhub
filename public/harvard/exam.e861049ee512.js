"use strict";

const skills = ["Deduction", "Quantitative reasoning", "Critical reading", "Data analysis", "Decision making"];
// Each pair tests one skill. The answer index starts at zero.
const paper = [
  ["Maya finished ahead of Leo but behind Sam. Jo finished behind Leo. Who came second?",
    ["Sam", "Leo", "Maya"], 2,
    "Write the names from first to last. “Behind Sam” puts Sam before Maya, and “ahead of Leo” puts Leo after her. Add Jo at the end and you get Sam, Maya, Leo, Jo. Only Sam finished ahead of Maya."],
  ["A key is in one of three boxes: A, B or C. Ana says it’s in box A. Ben says it’s not in box B. Only one of them is right. Where’s the key?",
    ["Box A", "Box B", "Box C"], 2,
    "Test each box against both statements. If the key is in A, Ana and Ben are both right. If it’s in B, they’re both wrong. In C, Ana is wrong and Ben is right. Only C meets the condition that exactly one person is right."],
  ["A shop cuts a price by 25%. Roughly how much must it raise the new price to get back to the original?",
    ["25%", "33.33%", "50%"], 1,
    "Start with 100. After the discount, the price is 75. To restore the missing 25, divide 25 by the new price, 75. That gives one third, or about 33.33%. A 25% increase would only bring the price to 93.75."],
  ["A clock loses 5 minutes every hour. You set it correctly at noon. What will it show at 6 pm that day?",
    ["5:55 pm", "5:25 pm", "5:30 pm"], 2,
    "Six hours pass between noon and 6 pm. The clock falls behind by 6 × 5 = 30 minutes. Subtract those 30 minutes from the actual time to get 5:30 pm. Adding them would describe a clock that runs fast."],
  ["A sign reads “Free entry for children under 12 when accompanied by an adult.” Who definitely qualifies?",
    ["An 11-year-old with an adult", "A 12-year-old with an adult", "A 10-year-old visiting alone"], 0,
    "The 12-year-old is not under 12, and the 10-year-old is alone. Only the 11-year-old with an adult meets both conditions."],
  ["A café sells twice as many cold drinks after changing its menu. What makes it hardest to credit the menu alone?",
    ["The chairs stayed the same", "A heatwave began the same day", "The new menu has larger print"], 1,
    "A heatwave gives customers a reason to buy cold drinks even if the menu stays the same. To investigate the menu’s effect, compare sales on days with similar temperatures before and after the change."],
  ["A team wins 9 of its first 10 games and 6 of its next 10. What percentage of all 20 games did it win?",
    ["60%", "75%", "90%"], 1,
    "Add the wins from both sets of games: 9 + 6 = 15. Divide by all 20 games, not just the first ten. The fraction 15/20 simplifies to 3/4, which is 75%."],
  ["Which bus route has the highest share of on-time trips?",
    ["Route A: 18 out of 20", "Route B: 42 out of 50", "Route C: 8 out of 10"], 0,
    "Divide each on-time count by the total trips on that route. A scores 90%, B scores 84% and C scores 80%. B has the most on-time trips, but A has the highest proportion."],
  ["You need to catch a 9:00 train. The walk takes 18 minutes and you want to arrive at least 10 minutes early. When’s the latest you can leave?",
    ["8:32", "8:28", "8:42"], 0,
    "Work backwards from 9:00. You need to arrive by 8:50, so subtract the 18-minute walk to get 8:32. Leaving at 8:28 would also work, but the question asks for the latest time."],
  ["You need 23 seats. Each small table seats 4 and each large one seats 6. Which option gives everyone a seat with the fewest tables?",
    ["3 large and 1 small", "6 small", "4 large"], 2,
    "Even three large tables seat only 18, so you need at least four tables. Four large tables give you 24 seats. Replacing one with a small table leaves only 22. Six small tables would seat everyone but use two more tables than necessary."],
  ["Every sealed parcel has a blue label. This parcel has no blue label. What must be true?",
    ["It’s empty", "It isn’t sealed", "It has been opened"], 1,
    "A sealed parcel would need a blue label. Nothing tells us whether this one was ever sealed or what it contains."],
  ["A code uses 2, 5 and 8 exactly once. The 5 comes before the 2. The 8 is not next to the 5. What is the code?",
    ["528", "852", "582"], 0,
    "To keep 8 and 5 apart, put 2 in the middle. Since 5 must come before 2, the order is 5, 2, 8."],
  ["A drink uses 2 parts juice to 3 parts water. How much juice is in 750 ml of the mixture?",
    ["300 ml", "250 ml", "450 ml"], 0,
    "There are five equal parts in total. Each is 750 ÷ 5 = 150 ml, and two of those parts are juice."],
  ["You cycle 12 km at 12 km/h, then return the same way at 6 km/h. What is your average speed for the trip?",
    ["9 km/h", "10 km/h", "8 km/h"], 2,
    "The outward ride takes one hour and the return takes two. Divide 24 km by three hours. Averaging the speeds directly would ignore the longer return time."],
  ["A review says, “The sequel is shorter than the original, but it feels twice as long.” What does the reviewer mean?",
    ["The sequel lasts twice as long", "The shorter film seems to drag", "The films run for the same time"], 1,
    "The word “feels” describes the reviewer’s experience. The actual running time is shorter, but the pacing makes it seem longer."],
  ["A museum says, “Most of our visitors this year came back at least once.” Which statement follows?",
    ["Everyone visited twice", "Most visited exactly twice", "More than half visited again"], 2,
    "“Most” means more than half. “At least once” allows multiple returns, so the sentence doesn’t specify exactly how often people came back."],
  ["Five people waited 2, 3, 4, 6 and 45 minutes. Which number is the median wait?",
    ["6 minutes", "12 minutes", "4 minutes"], 2,
    "The median is the middle value when the times are in order. The long 45-minute wait pulls the average up to 12, but the middle value stays at 4."],
  ["A poll let 100 people pick tea, coffee or both. All voted. If 68 chose tea and 54 chose coffee, how many chose both?",
    ["22", "14", "32"], 0,
    "There are 122 selections for 100 people. Each person who chose both contributed one extra selection, giving 22 people."],
  ["A hall costs 90 credits to rent. The alternative costs 6 credits per guest. At what guest count is the flat fee first cheaper?",
    ["15", "16", "14"], 1,
    "At 15 guests both prices are 90 credits. Guest 16 takes the per-person price to 96, making the flat fee cheaper for the first time."],
  ["You can carry 10 kg. Three unopened boxes weigh 6, 5 and 4 kg. Which pair lets you carry the most in one trip without going over?",
    ["6 and 4 kg", "6 and 5 kg", "5 and 4 kg"], 0,
    "The 6 kg and 4 kg boxes use the full allowance. The two heavier boxes total 11 kg and the two lighter ones total 9 kg."],
  ["Four friends each shake hands with every other friend once. How many handshakes are there?",
    ["12", "6", "4"], 1,
    "The first person shakes three hands. The next adds two new pairings, and the third adds one. Counting three for everyone would count each handshake twice."],
  ["A red light blinks every 6 seconds and a green one every 8 seconds. They blink together now. When will they next blink together?",
    ["14 seconds", "48 seconds", "24 seconds"], 2,
    "The red light blinks at 6, 12, 18 and 24 seconds. The green light blinks at 8, 16 and 24. Their first shared time is 24 seconds."],
  ["A square has a perimeter of 36 cm. What is its area?",
    ["81 cm²", "144 cm²", "72 cm²"], 0,
    "All four sides have the same length, so each measures 36 ÷ 4 = 9 cm. Area is side times side, or 9 × 9 = 81 cm²."],
  ["A bag holds 3 red and 2 blue beads. You draw two at random without putting the first back. What’s the chance both are blue?",
    ["1 in 5", "1 in 10", "1 in 4"], 1,
    "The first draw has a 2 in 5 chance of blue. If that happens, one blue remains among four beads. Multiply 2/5 by 1/4 to get 1/10."],
  ["“The concert will go ahead unless it rains.” On a dry evening, what does this announcement promise?",
    ["A refund", "A change of venue", "The concert will go ahead"], 2,
    "Rain is the stated exception. With no rain, the announcement says the concert will take place. It says nothing about refunds or a different venue."],
  ["Which sentence gives an opinion rather than a detail you could check against the printed book?",
    ["The ending is disappointing", "The book has 18 chapters", "The first chapter has no title"], 0,
    "Readers can disagree about how satisfying the ending is. Counting the chapters or checking the first page of chapter one can settle the other two claims."],
  ["Two groups took a test. Ten people averaged 80 points and thirty averaged 60. What was the average across all forty people?",
    ["65", "70", "75"], 0,
    "The groups earned 800 and 1,800 points. Divide the total of 2,600 by 40. The larger group has more influence on the combined average."],
  ["A cinema sold 240 tickets in May and 300 in June. What was the percentage increase from May?",
    ["20%", "60%", "25%"], 2,
    "Sales rose by 60 tickets. Measure that change against May’s starting figure: 60 ÷ 240 = 0.25, or 25%."],
  ["You have 50 minutes. A file takes 30 minutes to download unattended and 15 minutes to install afterwards. You also need 20 minutes to write a note. Which plan fits?",
    ["Write first, then start the download", "Start the download and write during it", "Write after installation"], 1,
    "The note fits inside the 30-minute download. Installation then takes 15 minutes, for a total of 45. Doing all three tasks in sequence takes 65 minutes."],
  ["You need 17 notebooks. Packs of 5 cost 8 credits and singles cost 2 credits each. Which purchase costs least and gives you enough?",
    ["Four packs", "Three packs and two singles", "Two packs and seven singles"], 1,
    "Four packs cost 32 credits. Two packs and seven singles cost 30. Three packs and two singles give exactly 17 notebooks for 24 + 4 = 28 credits."]
];
const total = paper.length;
const passMark = Math.ceil(total * 0.7);
const skillIndex = i => Math.floor(i / 2) % skills.length;

const exam = document.querySelector("#exam");
const modal = document.querySelector("dialog");
const landing = exam.innerHTML;
// History state survives a reload without exposing answers in the URL.
const saved = history.state?.harvard30Answers;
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
    <strong>The University Challenge</strong><b>${n + 1}/${total}</b>
    <div class="dots">${paper.map((_, i) => `<i class="${i < n ? "past" : i === n ? "current" : ""}"></i>`).join("")}</div>
  </div>
  <section class="card question">
    <span class="tag">${skills[skillIndex(n)]}</span>
    <h1>${prompt}</h1>
    ${choices.map((choice, i) => `<button data-choice="${i}"><b>${"ABC"[i]}</b>${choice}</button>`).join("")}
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
      Checking your ${total} answers against the answer key.
    </div>
  </section>`);
  const meter = exam.querySelector(".meter");
  score = 0;
  let checked = 0;
  function checkNext() {
    if (correct(checked)) score++;
    checked++;
    meter.firstElementChild.style.width = (checked / paper.length * 100) + "%";
    if (checked < paper.length) setTimeout(checkNext, 1800 / total);
    else setTimeout(ready, 500);
  }
  requestAnimationFrame(checkNext);
}

function ready() {
  render(`<section class="card ready unlock-card">
    <div class="seal">✓</div>
    <small>${resultAdsCompleted ? "1 of 2 ads complete" : `All ${total} answered`}</small><h1>Your result is ready</h1>
    <div class="inset"><small>Pass mark: ${passMark} out of ${total}</small>Find out how you did in each skill and see your grade.</div>
    <button class="primary" data-action="grade" aria-describedby="result-note">${resultAdsCompleted ? "Watch Ad 2 of 2" : "See My Result"} &nbsp; ›</button>
    <p id="result-note">${resultAdsCompleted ? "Watch one more short ad" : "Step 1 of 2 · Watch one short ad per step"} to reveal your result.</p>
  </section>`);
}

function result(open = false) {
  const n = score;
  const grade = ["F","F","F","F","F","E","D","C","B","A","A+"][Math.floor(10 * n / total)];
  const pass = n >= passMark;
  const scores = skills.map(() => 0);
  answers.forEach((_, i) => { if (correct(i)) scores[skillIndex(i)]++; });
  const key = open ? `<section class="card key">
    <small>Answer key</small><h2>${n === total ? "A perfect paper!" : (total - n) + " to review"}</h2>
    ${paper.map(([prompt, choices, answer, why], i) => `<section>
      <small>${i+1}. ${skills[skillIndex(i)]}</small><h3>${prompt}</h3>
      ${correct(i) ? "" : `<p class="wrong">✕ Your answer: ${choices[answers[i]]}</p>`}
      <p class="right">✓ ${correct(i) ? "Your answer" : "Correct answer"}: ${choices[answer]}</p>
      <p>${why}</p></section>`).join("")}
  </section>` : `<h2>What next?</h2>
    <section class="card key"><div class="callout"><small>Answer key</small>
    <svg width="28" height="28" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" fill="none"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
    <h3>${n === total ? "Explore every solution" : "See the " + (total - n) + " you missed"}</h3></div>
    <button class="primary" data-action="key">See the Answer Key</button>
    <p>Watch a short ad for all ${total} explanations.</p></section>`;
  render(`<section class="card result ${pass ? "pass" : ""}">
    <div class="grade">${grade}<small>Grade</small></div>
    <div><small>Your test result</small><h1>${pass ? "Pass" : "Not yet"}</h1>
    <p><strong>${n} out of ${total} correct.</strong> Pass mark: ${passMark}/${total}.</p></div>
  </section>${key}
  <section class="card scores"><small>Skill by skill</small><h2>Your Scores</h2>
    ${skills.map((skill,i) => `<div>${skill}<b>${scores[i]}/${total / skills.length}</b></div>`).join("")}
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
    const {reward} = await import("./reward.js?v=4");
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
    history.replaceState({...history.state, harvard30Answers: null, harvardQuizStart: false}, "");
    render(landing, "landing");
  } else if (choice !== undefined) {
    pending = true;
    answers.push(Number(choice));
    button.classList.add("picked");
    button.querySelector("b").textContent = "✦";
    exam.querySelectorAll("button").forEach(el => el.disabled = true);
    history.replaceState({...history.state, harvard30Answers: answers}, "");
    setTimeout(() => location.reload(), 450);
  } else if (action === "grade" || action === "key") unlock(action);
});

if (answers.length === paper.length) markPaper();
else if (answers.length) question();
document.documentElement.classList.remove("resuming-exam");
