import { reward } from "./reward.js?v=12";

const gate = document.querySelector("#beach-gate");
const buttons = gate.querySelectorAll("button");
const dialog = document.querySelector("dialog");
const key = `hub:${gate.dataset.guide}:v1`;
const displayUnit = "/22677279144/display";

function displaySlot(gpt, slot) {
  const service = gpt.pubads();
  gpt.display(slot);
  if (gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad ?? service.isInitialLoadDisabled?.()) {
    service.refresh([slot]);
  }
}

function showArticleAd() {
  const box = document.createElement("div");
  box.id = "guide-display";
  document.getElementById("beach-guide").before(box);
  const sizes = [[336, 280], [320, 100], [320, 50], [300, 250], [300, 100], [250, 250]];
  // The completed reward already established a ready GPT service.
  const gpt = window.googletag;
  const service = gpt.pubads();
  function rendered(event) {
    if (event.slot !== slot) return;
    service.removeEventListener("slotRenderEnded", rendered);
    if (event.isEmpty) box.remove();
    else box.style.minHeight = "";
  }
  let slot;
  try {
    slot = gpt.defineSlot(displayUnit, sizes, box.id);
    if (!slot) return box.remove();
    box.style.minHeight = "280px";
    slot.addService(service);
    service.addEventListener("slotRenderEnded", rendered);
    displaySlot(gpt, slot);
  } catch (error) {
    service.removeEventListener("slotRenderEnded", rendered);
    box.remove();
    console.warn("Article ad unavailable", error);
  }
}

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
    const slot = gpt.defineOutOfPageSlot(displayUnit, gpt.enums.OutOfPageFormat.INTERSTITIAL);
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
    displaySlot(gpt, slot);
  });
}

function unlock(justRewarded = false) {
  gate.remove();
  document.body.classList.remove("quiz");
  if (justRewarded) showArticleAd();
  window.scrollTo(0, 0);
  if (!/utm/i.test(location.search)) return;

  // Keep the link eligible for GPT, but handle its destination in this document.
  const rest = document.getElementById("guide-rest");
  const link = document.createElement("a");
  link.className = "btn guide-continue";
  link.href = location.pathname;
  link.textContent = "Continue Reading";
  for (const other of document.querySelectorAll("a")) {
    other.setAttribute("data-google-interstitial", "false");
  }
  rest.hidden = true;
  rest.before(link);
  function reveal() {
    rest.hidden = false;
    link.remove();
  }
  if (window.navigation && window.NavigateEvent?.prototype.intercept) {
    window.navigation.addEventListener("navigate", function onContinue(event) {
      if (!event.canIntercept || event.destination.url !== link.href ||
          event.navigationType === "traverse" || event.navigationType === "reload") return;
      window.navigation.removeEventListener("navigate", onContinue);
      event.intercept({ scroll: "manual", focusReset: "manual", handler: reveal });
    });
  } else {
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(history.state, "", link.href);
      reveal();
    });
  }
  prepareInterstitial();
}

// One handler per card: native button clicks bubble here too.
async function watchAd(event) {
  if (buttons[0].disabled || !gate.isConnected) return;
  const message = event.currentTarget.querySelector("[role=status]");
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
  unlock(true);
}

let unlocked = false;
try {
  // Previous multi-ad flows also stored the number of completed ads.
  const saved = Number(sessionStorage.getItem(key));
  unlocked = Number.isInteger(saved) && saved >= 1;
} catch { /* Private browsing can disable storage. */ }
if (unlocked) unlock();
else for (const card of gate.querySelectorAll(".cover")) card.addEventListener("click", watchAd);
