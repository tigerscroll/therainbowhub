import { reward } from "./reward.js?v=16";

const root = document.documentElement;
if (root.classList.contains("beach-entry")) {
  const overlay = document.querySelector("#beach-entry");
  const behind = document.querySelectorAll("body > header, body > footer, #beach-story");
  for (const el of behind) el.inert = true;
  overlay.focus({ preventScroll: true });
  mountUnlock(overlay, () => {
    root.classList.remove("beach-entry");
    for (const el of behind) el.inert = false;
    window.scrollTo(0, 0);
    document.querySelector("#beach-intro").focus({ preventScroll: true });
  });
}

export function mountUnlock(overlay, complete, warmup = []) {
  const buttons = overlay.querySelectorAll("[data-open]");
  const options = overlay.querySelector(".beach-options");
  const title = overlay.querySelector("#beach-title");
  const next = overlay.querySelector("#beach-continue");
  const progress = overlay.querySelector("#beach-progress");
  const note = document.querySelector("#beach-note");
  const status = overlay.querySelector("[role=status]");
  const target = warmup.length ? "challenge" : "article";
  let promptIndex = 0;
  let halfway = false;
  let busy = false;
  let trackedStart = false;

  function showPrompt() {
    const [prompt, ...choices] = warmup[promptIndex++];
    overlay.classList.add("warmup");
    title.textContent = prompt;
    note.textContent = promptIndex === warmup.length
      ? "Either answer starts the final short ad before the challenge."
      : "Warm-up questions don’t affect your score.";
    [...options.children].forEach((option, i) => {
      option.hidden = false;
      option.disabled = false;
      option.querySelector("span").textContent = choices[i];
    });
    overlay.focus({ preventScroll: true });
  }

  async function requestAd() {
    try {
      // Local previews only request ads when the mock is installed.
      if (window.googletag || /^(www\.)?therainbowhub\.com$/.test(location.hostname)) {
        return await reward(null, {
          requireClose: true,
          onVisible: () => {
            overlay.classList.add("ad-visible");
            if (halfway || promptIndex || trackedStart) return;
            window.initMetaPixel();
            trackedStart = true;
            window.fbq("trackCustom", "QuizStart");
            console.log("[QuizStart] Opening ad started; Meta event queued.");
          },
        });
      }
    } catch (error) {
      console.warn("Opening ad unavailable", error);
      return "unavailable";
    } finally {
      overlay.classList.remove("ad-visible");
    }
  }

  async function unlock({ currentTarget: button }) {
    if (busy) return;
    busy = true;
    status.textContent = "";
    for (const control of buttons) control.disabled = true;
    const finalStep = halfway || (warmup.length > 0 && promptIndex === warmup.length);
    if (promptIndex === 0 || finalStep) {
      const label = button.querySelector("span");
      const original = label.textContent;
      label.textContent = "Loading…";
      const outcome = await requestAd();
      label.textContent = original;
      if (outcome !== "granted") {
        status.textContent = outcome === "cancelled"
          ? "Ad closed early. Try again to continue."
          : "No ad available right now. Please try again.";
        busy = false;
        for (const control of buttons) control.disabled = false;
        button.focus({ preventScroll: true });
        return;
      }
    }
    overlay.classList.add("next-loading");
    status.textContent = finalStep ? `Opening ${target}…` : "Loading next step…";
    await new Promise(resolve => setTimeout(resolve, 550));
    if (finalStep) return complete();
    status.textContent = "";
    overlay.classList.remove("next-loading");
    busy = false;
    if (promptIndex < warmup.length) return showPrompt();
    halfway = true;
    options.hidden = true;
    title.textContent = "Almost there!";
    progress.hidden = false;
    next.hidden = false;
    note.textContent = `Watch one more short ad to unlock the ${target}.`;
    overlay.classList.remove("warmup");
    overlay.classList.add("halfway");
    next.disabled = false;
    next.focus({ preventScroll: true });
  }
  for (const button of buttons) button.onclick = unlock;
}
