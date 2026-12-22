import { reward } from "./reward.js?v=12";

const gate = document.querySelector("#beach-gate");
const buttons = gate.querySelectorAll("button");
const dialog = document.querySelector("dialog");
const key = `hub:${gate.dataset.guide}:v1`;

function prepareInterstitial() {
  const gpt = (window.googletag ||= { cmd: [] });
  // On a return visit the reward has already been earned, but AY may still
  // be configuring GPT. Don't enable services early or delay the link.
  const deadline = Date.now() + 10000;
  gpt.cmd.push(function requestWhenReady() {
    if (!gpt.pubadsReady) {
      if (Date.now() < deadline) setTimeout(requestWhenReady, 100);
      return;
    }
    const slot = gpt.defineOutOfPageSlot("/22677279144/display", gpt.enums.OutOfPageFormat.INTERSTITIAL);
    if (!slot) return;
    const service = gpt.pubads();
    slot.addService(service);
    slot.setConfig({
      interstitial: {
        triggers: {
          navBar: false, unhideWindow: false, inactivity: false,
          endOfArticle: false, continueReading: false, backward: false,
        },
      },
    });
    gpt.display(slot);
    if (gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad ?? service.isInitialLoadDisabled?.()) {
      service.refresh([slot]);
    }
  });
}

function unlock() {
  gate.remove();
  document.body.classList.remove("quiz");
  window.scrollTo(0, 0);
  if (!/utm/i.test(location.search)) return;

  // Use ordinary same-tab navigation so reading never depends on ad fill.
  const rest = document.getElementById("guide-rest");
  const link = document.createElement("a");
  link.className = "btn guide-continue";
  link.href = location.pathname + "#guide-rest";
  link.textContent = "Continue Reading";
  for (const other of document.querySelectorAll("a")) {
    other.setAttribute("data-google-interstitial", "false");
  }
  rest.hidden = true;
  rest.before(link);
  prepareInterstitial();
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
