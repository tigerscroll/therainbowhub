const puzzles = [
  {
    prompt: "Which of these does not belong: apple, banana, carrot, grape, strawberry?",
    options: ["Apple", "Banana", "Carrot", "Grape"], points: [0, 0, 6, 0],
    topic: "Sorting things into groups", why: "Carrot is the only vegetable in the list. The other items belong to the fruit group.",
  },
  {
    prompt: "An author creates a book. Who has the equivalent relationship to a painting?",
    options: ["Museum", "Painter", "Paint", "Frame"], points: [0, 6, 1, 0],
    topic: "Analogies", why: "The relationship is creator to work. A museum displays a painting; a painter makes one.",
  },
  {
    prompt: "Mary is taller than John. John is taller than Peter. Peter is taller than Anna. Who is shortest?",
    options: ["Mary", "John", "Peter", "Anna"], points: [0, 0, 1, 6],
    topic: "Following a chain of clues", why: "The comparisons give one order from tallest to shortest: Mary, John, Peter, then Anna.",
  },
  {
    prompt: "All bloops are razzies. All razzies are lazzies. Must every bloop be a lazzy?",
    options: ["True", "False", "Cannot be determined", "It depends on the context"], points: [6, 0, 1, 0],
    topic: "Deduction", why: "If the first group sits inside the second, and the second inside the third, the first is also inside the third.",
  },
  {
    prompt: "Find the next number: 2, 6, 18, 54, …",
    options: ["108", "162", "148", "172"], points: [1, 6, 0, 0],
    topic: "Number sequences", why: "Each number is three times the last. Multiply 54 by 3 to get 162.",
  },
  {
    prompt: "Which shape completes the grid?",
    options: ["Circle", "Square", "Triangle", "Diamond"], points: [0, 1, 6, 0],
    matrix: ["▲", "■", "●", "■", "●", "▲", "●", "▲", "?"],
    topic: "Visual patterns", why: "Each row shifts the shapes left, moving the first one to the far right. The missing shape is a triangle.",
  },
  {
    prompt: "It’s 3:15 on an analogue clock. What’s the smaller angle between the hands?",
    options: ["0°", "7.5°", "15°", "90°"], points: [0, 6, 1, 0],
    topic: "Spatial reasoning", why: "The minute hand sits on 3. The hour hand has moved a quarter of the 30° distance from 3 to 4, or 7.5°.",
  },
  {
    prompt: "A farmer starts with 17 sheep. All but 9 die. How many are left alive?",
    options: ["8 sheep", "9 sheep", "17 sheep", "No sheep"], points: [0, 6, 0, 0],
    topic: "Reading carefully", why: "‘All but 9’ means nine were the exception. Those nine sheep survived.",
  },
];

const $ = selector => document.querySelector(selector);
const dialog = $("#guess");
const stages = [...dialog.querySelectorAll("[data-stage]")];
const entries = [...document.querySelectorAll("[data-quiz-entry]")];
let stage;
let loaderFrame;
let index = 0;
let score = 0;
let locked = false;
let quizTimer;

function showStage(next, focus = true) {
  cancelAnimationFrame(loaderFrame);
  stage = next;
  for (const panel of stages) panel.hidden = panel.dataset.stage !== next;
  if (!dialog.open) dialog.showModal();
  document.documentElement.dataset.guess = "";
  const active = stages.find(panel => !panel.hidden);
  if (focus) {
    const title = active.querySelector("h2");
    if (title) title.focus({preventScroll: true});
  }
  if (next !== "loading") return;
  const progress = active.querySelector("progress");
  const percent = active.querySelector("[data-percent]");
  const origin = performance.now();
  const duration = 2200;
  progress.value = 0;
  percent.textContent = "0%";
  function tick(now) {
    const amount = Math.min(100, Math.round((now - origin) * 100 / duration));
    percent.textContent = `${amount}%`;
    progress.value = amount;
    if (now - origin < duration) loaderFrame = requestAnimationFrame(tick);
    else showStage("ready");
  }
  loaderFrame = requestAnimationFrame(tick);
}

for (const link of entries) {
  const url = new URL(link.href);
  for (const [key, value] of demoQuery) {
    if (campaignPattern.test(key)) url.searchParams.append(key, value);
  }
  link.href = url.href;
}

function finishDemoAd() {
  // Like the reference, close the offer and reveal the existing landing page.
  // The visitor still chooses when to follow its link to the quiz.
  try { sessionStorage.setItem(demoRewardKey, String(Date.now() + 10 * 60 * 1000)); } catch {}
  delete document.documentElement.dataset.guess;
  dialog.close();
  entries[0].focus({preventScroll: true});
}

dialog.addEventListener("click", event => {
  const button = event.target.closest("button[data-next]");
  if (!button || !dialog.contains(button)) return;
  if (button.dataset.next === "complete") finishDemoAd();
  else showStage(button.dataset.next);
});
dialog.addEventListener("cancel", event => {
  event.preventDefault();
  if (stage === "ad") showStage("ready");
});
const menu = $(".menu");
menu.addEventListener("click", () => {
  const expanded = menu.getAttribute("aria-expanded") === "true";
  menu.setAttribute("aria-expanded", String(!expanded));
  $("#site-nav").toggleAttribute("data-open", !expanded);
});
for (const link of $("#site-nav").querySelectorAll("a")) {
  link.addEventListener("click", () => {
    menu.setAttribute("aria-expanded", "false");
    $("#site-nav").removeAttribute("data-open");
  });
}

function renderQuestion(focus = false) {
  const question = puzzles[index];
  $("#step").textContent = `Question ${index + 1} of ${puzzles.length}`;
  $("#progress").value = index + 1;
  $("#quiz").setAttribute("aria-labelledby", "question-title");
  $("#question-title").textContent = `${index + 1}. ${question.prompt}`;
  const stimulus = $("#stimulus");
  stimulus.hidden = !question.matrix;
  stimulus.replaceChildren();
  if (question.matrix) {
    stimulus.className = "matrix";
    stimulus.setAttribute("aria-label", "Row one: triangle, square, circle. Row two: square, circle, triangle. Row three: circle, triangle, missing shape.");
    for (const shape of question.matrix) {
      const cell = document.createElement("span");
      cell.textContent = shape;
      cell.setAttribute("aria-hidden", "true");
      stimulus.append(cell);
    }
  }
  const answers = $("#answers");
  answers.replaceChildren();
  question.options.forEach((label, option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.onclick = () => answer(button, question.points[option]);
    answers.append(button);
  });
  if (focus) $("#question-title").focus({preventScroll: true});
}

function answer(button, points) {
  if (locked) return;
  locked = true;
  score += points;
  button.dataset.selected = "";
  for (const option of $("#answers").children) option.disabled = true;
  quizTimer = setTimeout(() => {
    locked = false;
    index++;
    if (index === puzzles.length) showResult();
    else renderQuestion(true);
  }, 170);
}

function showResult() {
  const [range, band] = score <= 10 ? ["70 to 90", "Below average"]
    : score <= 24 ? ["90 to 109", "Average"]
      : score <= 38 ? ["110 to 129", "Above average"] : ["130 and above", "Very high"];
  $("#question-screen").hidden = true;
  $("#result").hidden = false;
  $("#step").textContent = "Your result";
  $("#quiz").setAttribute("aria-labelledby", "result-title");
  $("#score").textContent = `You scored ${score} out of 48`;
  $("#result-title").textContent = `Estimated IQ: ${range} (${band})`;
  $("#result-note").textContent = "This range is for entertainment only, not a measured IQ. See the explanations below for what each answer was testing.";
  $("#result-title").focus({preventScroll: true});
}

function resetQuiz() {
  clearTimeout(quizTimer);
  score = 0;
  index = 0;
  locked = false;
  $("#question-screen").hidden = false;
  $("#result").hidden = true;
  renderQuestion(!$("#quiz-page").hidden);
}
$("#again").addEventListener("click", resetQuiz);

const review = $("#review");
for (const [number, question] of puzzles.entries()) {
  const heading = document.createElement("h3");
  heading.textContent = `Question ${number + 1}: ${question.topic}`;
  const explanation = document.createElement("p");
  explanation.textContent = question.why;
  review.append(heading, explanation);
}
renderQuestion();
if ("guess" in document.documentElement.dataset) showStage("guess", false);
