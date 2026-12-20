const studio = document.querySelector("#portrait-studio");
const portrait = studio.querySelector("svg");
const controls = studio.querySelector("#portrait-options");
const reveal = studio.querySelector("#portrait-reveal");
const caption = studio.querySelector("h2");
for (const swatch of controls.querySelectorAll('[name="skin"] button')) {
  swatch.style.backgroundColor = swatch.value;
}
const touches = {
  plain: "Just you and that unmistakable smile. You’re the one in the birthday photo who started laughing before anyone said “cheese”.",
  frames: "Still wearing your favourite frames. You look over the top of them whenever someone suggests you might like a quiet birthday this year.",
  beard: "Your silver beard is immaculate. That took some doing, considering you’ve just blown out the candles on an enormous chocolate cake.",
  gold: "Those gold hoops catch the light as you turn to the camera. You’ve already kicked off your shoes for the next dance.",
};

for (const group of controls.querySelectorAll("fieldset")) {
  group.addEventListener("click", event => {
    const choice = event.target.closest("button");
    if (!choice) return;
    group.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
    choice.setAttribute("aria-pressed", "true");
    if (group.name === "skin") portrait.style.setProperty("--skin", choice.value);
    else portrait.dataset[group.name] = choice.value;
  });
}

reveal.addEventListener("click", () => {
  const older = !controls.hidden;
  controls.hidden = older;
  portrait.classList.toggle("older", older);
  portrait.setAttribute("aria-label", older ? "Your illustrated portrait at 80" : "Your illustrated portrait");
  caption.textContent = older ? "You at 80" : "Choose your look";
  const story = studio.querySelector("#portrait-story");
  story.hidden = !older;
  story.textContent = older ? touches[portrait.dataset.touch] : "";
  reveal.textContent = older ? "Change my look" : "See me at 80";
  if (studio.getBoundingClientRect().top < 0) studio.scrollIntoView();
});
