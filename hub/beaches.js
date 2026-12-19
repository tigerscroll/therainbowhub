import { reward } from "./reward.js?v=10";

const gate = document.querySelector("#beach-gate");
const button = gate.querySelector("button");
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

function render({ animate = false } = {}) {
  if (completed === meter.max) {
    gate.remove();
    document.body.classList.remove("quiz");
    window.scrollTo(0, 0);
    return;
  }
  if (completed) {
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
