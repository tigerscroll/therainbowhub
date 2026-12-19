import { preloadReward, reward } from "./reward.js?v=9";

const gate = document.querySelector("#beach-gate");
const button = gate.querySelector("button");
const label = button.querySelector(".start");
const meter = gate.querySelector("progress");
const info = gate.querySelector(".unlock-info");
const counter = gate.querySelector(".subtitle");
const note = gate.querySelector("#note");
const message = gate.querySelector("[role=status]");
const dialog = document.querySelector("dialog");
const guide = document.querySelector("#beach-guide");
const key = "hub:beaches:v1";
let completed = 0;
try {
  const saved = Number(sessionStorage.getItem(key));
  if (Number.isInteger(saved) && saved >= 0 && saved <= meter.max) completed = saved;
} catch { /* Private browsing can disable storage. */ }

function render() {
  if (completed === meter.max) {
    guide.querySelector(".lead").prepend(gate.querySelector("h1"));
    gate.remove();
    document.body.classList.remove("quiz");
    guide.hidden = false;
    window.scrollTo(0, 0);
    return;
  }
  const remaining = meter.max - completed;
  if (completed) {
    counter.hidden = meter.hidden = false;
    meter.value = completed;
    counter.textContent = `${completed} of ${meter.max} ads complete`;
  }
  note.textContent = completed === 0
    ? `Watch ${meter.max} short ads to unlock all 10 destinations.`
    : remaining === 1 ? "One last ad unlocks the guide." : `${remaining} more ads to unlock the guide.`;
  label.textContent = completed === 0 ? "Watch first ad"
    : remaining === 1 ? "Watch final ad" : "Watch next ad";
  info.classList.add("open");
  // Prepare one slot, but only show it on a separate, explicit tap.
  preloadReward();
}

button.addEventListener("click", async () => {
  if (button.disabled) return;
  if (!info.classList.contains("open")) {
    render();
    // A double tap on SEE NOW must not also start the first ad.
    button.disabled = true;
    setTimeout(() => { button.disabled = false; }, 350);
    return;
  }
  button.disabled = true;
  message.textContent = "";
  let outcome;
  try {
    dialog.showModal();
    outcome = await reward(dialog);
  } catch (error) {
    console.warn("Beach guide ad unavailable", error);
  } finally {
    if (dialog.open) dialog.close();
    button.disabled = false;
  }
  if (outcome !== "granted") {
    message.textContent = outcome === "cancelled"
      ? "Ad not completed. Your progress is unchanged."
      : "No ad available right now. Please try again later.";
    return;
  }
  completed++;
  try {
    sessionStorage.setItem(key, String(completed));
  } catch { /* Continue in memory. */ }
  render();
});
if (completed) render();
