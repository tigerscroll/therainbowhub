const profiles = {
  explorer: [
    "The Explorer",
    "You’d fall for someone who says, “Let’s see where this road goes.” They notice a new bakery on the walk home and suddenly you have a Saturday plan. What matters to you is discovering things together, even a few streets from home.",
    "Each pick one place nearby that neither of you has visited. Keep the destinations secret until you arrive.",
  ],
  anchor: [
    "The Steady Partner",
    "You’d fall for the person who remembers the day of your big meeting and calls as soon as it’s over. You notice when someone keeps a promise, shares the work and makes it easy to relax in their company.",
    "Cook a favourite meal together, put your phones away and take a long walk while the dishes wait.",
  ],
  wit: [
    "The Best Friend",
    "You’d fall for someone who can catch your eye across a room and make you both laugh. They know when to listen and when it’s finally time to tell the joke. You want a collection of stories that only the two of you find funny.",
    "Draw each other’s portraits without looking at the paper. Give each masterpiece a title before the grand unveiling.",
  ],
  romantic: [
    "The Thoughtful Romantic",
    "You’d fall for someone who remembers a song you mentioned once and puts it on years later. You love the quiet evidence that someone has been paying attention, especially when it turns a small moment into a tradition.",
    "Make a playlist together. Take turns choosing songs and telling the story behind each one.",
  ],
};

const match = document.querySelector("#match");
const questions = [...match.querySelectorAll(".question")];
const progress = match.querySelector(".progress");
const result = match.querySelector("#match-result");
const answers = [];

function render() {
  const index = answers.length;
  const finished = index === questions.length;
  questions.forEach((question, i) => { question.hidden = i !== index; });
  progress.hidden = finished;
  result.hidden = !finished;
  if (!finished) {
    progress.querySelector("strong").textContent = `Question ${index + 1} of ${questions.length}`;
    progress.querySelector(".dots").innerHTML = questions.map((_, i) =>
      `<i class="${i < index ? "past" : i === index ? "current" : ""}"></i>`
    ).join("");
    return;
  }
  // If two profiles tie, favour the most recent choice between them.
  const totals = {};
  for (const answer of answers) totals[answer] = (totals[answer] ?? 0) + 1;
  const best = Math.max(...Object.values(totals));
  const winner = answers.findLast(answer => totals[answer] === best);
  const [name, description, date] = profiles[winner];
  result.querySelector("h2").textContent = name;
  result.querySelector("p").textContent = description;
  result.querySelector("aside p").textContent = date;
}

match.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.closest("[hidden]")) return;
  if (result.contains(button)) answers.length = 0;
  else answers.push(button.value);
  render();
  if (match.getBoundingClientRect().top < 0) match.scrollIntoView();
});
render();
