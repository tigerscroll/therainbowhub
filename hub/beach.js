import { reward } from "./reward.js?v=16";

const root = document.documentElement;
if (root.classList.contains("beach-entry")) {
  const overlay = document.querySelector("#beach-entry");
  const buttons = overlay.querySelectorAll("[data-open]");
  const options = overlay.querySelector(".beach-options");
  const next = overlay.querySelector("#beach-continue");
  const progress = overlay.querySelector("#beach-progress");
  const note = document.querySelector("#beach-note");
  const status = overlay.querySelector("[role=status]");
  const intro = document.querySelector("#beach-intro");
  const behind = document.querySelectorAll("body > header, body > footer, #beach-story");
  let halfway = false;
  let busy = false;
  let trackedStart = false;

  function openArticle() {
    root.classList.remove("beach-entry");
    for (const el of behind) el.inert = false;
    window.scrollTo(0, 0);
    intro.focus({ preventScroll: true });
  }

  for (const el of behind) el.inert = true;
  overlay.focus({ preventScroll: true });

  async function requestAd() {
    try {
      // Local previews only request ads when the mock is installed.
      if (window.googletag || /^(www\.)?therainbowhub\.com$/.test(location.hostname)) {
        return await reward(null, {
          requireClose: true,
          onVisible: () => {
            overlay.classList.add("ad-visible");
            if (halfway || trackedStart) return;
            window.initMetaPixel();
            trackedStart = true;
            window.fbq("trackCustom", "QuizStart");
            console.log("[QuizStart] Opening ad started; Meta event queued.");
          },
        });
      }
    } catch (error) {
      console.warn("Travel guide ad unavailable", error);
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
    overlay.classList.add("next-loading");
    status.textContent = halfway ? "Opening article…" : "Loading next step…";
    await new Promise(resolve => setTimeout(resolve, 550));
    if (halfway) return openArticle();
    halfway = true;
    options.hidden = true;
    overlay.querySelector("#beach-title").textContent = "Almost there!";
    progress.hidden = false;
    next.hidden = false;
    note.textContent = "Watch one more short ad to unlock the article.";
    status.textContent = "";
    overlay.classList.remove("next-loading");
    overlay.classList.add("halfway");
    busy = false;
    next.disabled = false;
    next.focus({ preventScroll: true });
  }
  for (const button of buttons) button.onclick = unlock;
}
