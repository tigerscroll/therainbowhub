import { preloadReward, reward } from "./reward.js?v=10";

const rewardOptions = { requireClose: true };

const gate = document.querySelector("#beach-gate");
const button = gate.querySelector("button");
const label = button.querySelector(".start");
const meter = gate.querySelector("progress");
const counter = gate.querySelector(".subtitle");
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
  if (completed) {
    meter.hidden = false;
    meter.value = completed;
    counter.textContent = `${completed} of ${meter.max} ads complete`;
    label.textContent = "Continue";
  }
  // Prepare one slot, but only show it on a separate, explicit tap.
  preloadReward(rewardOptions);
}

button.addEventListener("click", async () => {
  if (button.disabled) return;
  button.disabled = true;
  message.textContent = "";
  let outcome;
  try {
    dialog.showModal();
    outcome = await reward(dialog, undefined, rewardOptions);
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
render();
