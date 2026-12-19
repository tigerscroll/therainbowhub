import { reward } from "./reward.js?v=10";

const gate = document.querySelector("#beach-gate");
const button = gate.querySelector(".beach-action");
const label = button.querySelector(".start");
const meter = gate.querySelector("progress");
const counter = gate.querySelector(".subtitle");
const message = gate.querySelector("[role=status]");
const dialog = document.querySelector("dialog");
const key = "hub:beaches:v1";
let completed = 0;
try {
  const saved = Number(sessionStorage.getItem(key));
  if (Number.isInteger(saved) && saved >= 0 && saved <= meter.max) completed = saved;
} catch { /* Private browsing can disable storage. */ }

// Both answers open the same guide offer. No response is saved or sent.
if (document.documentElement.classList.contains("beach-poll")) {
  if (completed) document.documentElement.classList.remove("beach-poll");
  else {
    gate.querySelector("#note").textContent = `Watch ${meter.max} short ads to unlock the guide.`;
    for (const answer of gate.querySelectorAll(".beach-options button")) {
      answer.addEventListener("click", () => {
        document.documentElement.classList.remove("beach-poll");
        button.disabled = true;
        // A double tap on Yes or No should not also start an ad.
        setTimeout(() => { button.disabled = false; }, 350);
      });
    }
  }
}

function render({ animate = false } = {}) {
  if (completed === meter.max) {
    gate.remove();
    document.body.classList.remove("quiz");
    window.scrollTo(0, 0);
    return;
  }
  if (completed) {
    gate.querySelector("#note").textContent = "Complete short ads to continue.";
    meter.hidden = false;
    if (animate && completed === 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Paint the empty track before starting the same transition as later steps.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        meter.value = completed;
      }));
    } else {
      meter.value = completed;
    }
    counter.textContent = `${completed} of ${meter.max} ads complete`;
    label.textContent = "Continue";
  }
}

button.addEventListener("click", async () => {
  if (button.disabled) return;
  button.disabled = true;
  message.textContent = "";
  let outcome;
  try {
    dialog.showModal();
    outcome = await reward(dialog, undefined, { requireClose: true });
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
  render({ animate: true });
});
render();
