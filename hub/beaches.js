import { reward } from "./reward.js?v=12";

const gate = document.querySelector("#beach-gate");
const buttons = gate.querySelectorAll("button");
const dialog = document.querySelector("dialog");
const key = `hub:${gate.dataset.guide}:v1`;
function unlock() {
  gate.remove();
  document.body.classList.remove("quiz");
  window.scrollTo(0, 0);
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
      ? "Ad not completed. Please try again."
      : "No ad available right now. Please try again later.";
    return;
  }
  try {
    sessionStorage.setItem(key, "1");
  } catch { /* The guide still opens without storage. */ }
  unlock();
}

let unlocked = false;
try {
  // Previous multi-ad flows also stored the number of completed ads.
  const saved = Number(sessionStorage.getItem(key));
  unlocked = Number.isInteger(saved) && saved >= 1;
} catch { /* Private browsing can disable storage. */ }
if (unlocked) unlock();
else for (const button of buttons) button.addEventListener("click", watchAd);
