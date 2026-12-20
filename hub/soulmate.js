const stories = [
  "I let you have the book. You tore a corner off the receipt, wrote down your number and told me to call when I wanted my turn. I bought another copy on the way home so we could read it together.",
  "I asked if you wanted to share my umbrella. It was barely big enough for one, and by the time we reached your street we each had one soaked shoulder. You asked if I wanted to walk around the block again.",
  "We both got the words wrong at exactly the same moment. You turned around to see who else was singing about a submarine. I still prefer our version.",
];

// One row per month, with a signature for each meeting and a second date.
const letters = [
  [["Alex", "Noa", "Remy"], "I’ve found a café where we can play chess. I’ll let you go first."],
  [["Sam", "Riley", "Ari"], "I still owe you a dance. How about tonight?"],
  [["Charlie", "Kai", "Robin"], "Bring your camera. I know a place where the whole city fits in one photo."],
  [["Dani", "Jules", "Morgan"], "Meet me at the market. We can each pick one thing for a picnic."],
  [["Eli", "Jamie", "Sasha"], "The little cinema is showing your favourite film on Friday. Two seats in the back?"],
  [["Taylor", "Mika", "Casey"], "I’ve packed two spoons. You choose the ice cream."],
  [["Lou", "River", "Marley"], "There’s a night train to the coast. Shall we watch the sunrise by the sea?"],
  [["Val", "Jordan", "Ash"], "I found a photo booth. Let’s see if we can keep a straight face for four pictures."],
  [["Nico", "Eden", "Frankie"], "Come over for dinner. I’m trying your recipe and I may need rescuing."],
  [["Jo", "Ren", "Blair"], "The museum opens late on Thursday. Let’s find the painting we’d both take home."],
  [["Billie", "Lee", "Cameron"], "You bring three songs, I’ll bring three. Let’s make a playlist for the drive."],
  [["Sky", "Andrea", "Quinn"], "Meet me by the river at dusk. The lights come on just after six."],
];

const steps = [...document.querySelector("#letters").children];
const [months, meetings, letter] = steps;
let month;
function show(step) {
  for (const panel of steps) panel.hidden = panel !== step;
  const { top, bottom } = step.getBoundingClientRect();
  if (top < 0 || bottom > innerHeight) step.scrollIntoView({ block: "start" });
}

months.querySelectorAll("button").forEach((button, index) => {
  button.onclick = () => {
    month = index;
    show(meetings);
  };
});
meetings.querySelectorAll("button").forEach((button, index) => {
  button.onclick = () => {
    const [names, date] = letters[month];
    letter.querySelector("#story").textContent = stories[index];
    letter.querySelector("h2").textContent = names[index];
    letter.querySelector("#postscript").textContent = "P.S. " + date;
    show(letter);
  };
});
letter.querySelector("button").onclick = () => show(months);
