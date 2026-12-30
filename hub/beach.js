import { reward } from "./reward.js?v=16";

const root = document.documentElement;
if (root.classList.contains("beach-entry")) {
  const overlay = document.querySelector("#beach-entry");
  const button = overlay.querySelector("[data-open]");
  const label = button.querySelector("span");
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
  overlay.onkeydown = event => {
    if (event.key === "Escape" && !busy) openArticle();
  };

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

  button.onclick = async () => {
    if (busy) return;
    busy = true;
    status.textContent = "";
    button.disabled = true;
    label.textContent = "Loading…";
    const outcome = await requestAd();
    busy = false;
    button.disabled = false;
    if (outcome === "cancelled") {
      label.textContent = halfway ? "Continue" : "See now";
      status.textContent = "Ad closed early. Try again to continue.";
      button.focus({ preventScroll: true });
    } else if (!halfway) {
      // As before, skip an unavailable slot rather than blocking the reader.
      halfway = true;
      progress.hidden = false;
      label.textContent = "Continue";
      note.textContent = "Watch one more short ad to unlock the article.";
      button.setAttribute("aria-describedby", "beach-progress beach-note");
      button.focus({ preventScroll: true });
    } else {
      openArticle();
    }
  };
}
