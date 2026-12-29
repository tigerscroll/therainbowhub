import { reward } from "./reward.js?v=16";

const root = document.documentElement;
if (root.classList.contains("beach-entry")) {
  const overlay = document.querySelector("#beach-entry");
  const more = document.querySelector("#beach-more");
  const intro = document.querySelector("#beach-intro");
  const rest = document.querySelector("#beach-rest");
  const behind = document.querySelectorAll("body > header, body > footer, #beach-story");
  let busy = false;
  let trackedStart = false;

  function openIntro() {
    root.classList.remove("beach-entry");
    for (const el of behind) el.inert = false;
    window.scrollTo(0, 0);
    intro.focus({ preventScroll: true });
  }

  for (const el of behind) el.inert = true;
  overlay.focus({ preventScroll: true });
  overlay.onkeydown = event => {
    if (event.key === "Escape" && !busy) openIntro();
  };

  async function unlock(button, panel) {
    if (busy) return;
    busy = true;
    const label = button.textContent;
    const status = panel.querySelector("[role=status]");
    status.textContent = "";
    button.textContent = "Loading…";
    for (const el of panel.querySelectorAll("button")) el.disabled = true;
    let outcome;
    try {
      // The local preview never requests live inventory. Both answers use the same slot.
      if (window.googletag || /^(www\.)?therainbowhub\.com$/.test(location.hostname)) {
        outcome = await reward(null, {
          requireClose: true,
          onVisible: () => {
            panel.classList.add("ad-visible");
            if (panel !== overlay || trackedStart) return;
            window.initMetaPixel();
            trackedStart = true;
            window.fbq("trackCustom", "QuizStart");
            console.log("[QuizStart] Opening ad started; Meta event queued.");
          },
        });
      }
    } catch (error) {
      console.warn("Beach ad unavailable", error);
      outcome = "unavailable";
    } finally {
      panel.classList.remove("ad-visible");
      for (const el of panel.querySelectorAll("button")) el.disabled = false;
      button.textContent = label;
      busy = false;
    }
    if (outcome === "cancelled") {
      status.textContent = "Ad closed early. Try again to continue.";
      button.focus({ preventScroll: true });
    } else if (panel === overlay) {
      openIntro();
    } else {
      root.classList.remove("beach-preview");
      rest.focus({ preventScroll: true });
    }
  }
  for (const button of overlay.querySelectorAll("[data-open]")) {
    button.onclick = () => unlock(button, overlay);
  }
  const read = more.querySelector("button");
  read.onclick = () => unlock(read, more);
}
