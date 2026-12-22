import { reward } from "./reward.js?v=12";

const gate = document.querySelector("#beach-gate");
const buttons = gate.querySelectorAll("button");
const label = gate.querySelector(".start");
const meter = gate.querySelector("progress");
const counter = gate.querySelector(".subtitle");
const dialog = document.querySelector("dialog");
const key = `hub:${gate.dataset.guide}:v1`;
let completed = 0;
try {
  const saved = Number(sessionStorage.getItem(key));
  // Honour progress from the previous, longer unlock flow.
  if (Number.isInteger(saved) && saved >= 0) completed = Math.min(saved, meter.max);
} catch { /* Private browsing can disable storage. */ }

function render({ animate = false } = {}) {
  if (completed === meter.max) {
    gate.remove();
    document.body.classList.remove("quiz");
    window.scrollTo(0, 0);
    return;
  }
  if (completed) {
    document.documentElement.classList.remove("beach-poll");
    meter.style.setProperty("--ad-count", meter.max);
    meter.hidden = false;
    if (animate && completed === 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Paint the empty track before animating to halfway.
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

// Both answers start the same ad. Lock both while it runs; never record the answer.
async function watchAd(event) {
  const button = event.currentTarget;
  if (button.disabled) return;
  const message = button.closest(".cover").querySelector("[role=status]");
  for (const control of buttons) control.disabled = true;
  message.textContent = "";
  let outcome;
  try {
    dialog.showModal();
    outcome = await reward(dialog, undefined, { requireClose: true });
  } catch (error) {
    console.warn("Guide ad unavailable", error);
  } finally {
    if (dialog.open) dialog.close();
    for (const control of buttons) control.disabled = false;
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
}
for (const button of buttons) button.addEventListener("click", watchAd);
render();
