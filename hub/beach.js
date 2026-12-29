import { reward } from "./reward.js?v=16";

const root = document.documentElement;
if (root.classList.contains("beach-entry")) {
  const overlay = document.querySelector("#beach-entry");
  const question = document.querySelector("#beach-question");
  const buttons = overlay.querySelectorAll("[data-open]");
  const note = document.querySelector("#beach-note");
  const status = overlay.querySelector("[role=status]");
  const intro = document.querySelector("#beach-intro");
  const behind = document.querySelectorAll("body > header, body > footer, #beach-story");
  let step = "age";
  let busy = false;
  let trackedStart = false;

  function openArticle() {
    root.classList.remove("beach-entry");
    for (const el of behind) el.inert = false;
    window.scrollTo(0, 0);
    intro.focus({ preventScroll: true });
  }

  function followUp(next, title, secondChoice) {
    step = next;
    overlay.classList.add("follow-up");
    question.textContent = title;
    buttons[0].textContent = "YES";
    buttons[1].textContent = secondChoice;
    note.hidden = step === "secret";
    for (const el of [overlay, ...buttons]) {
      if (note.hidden) el.removeAttribute("aria-describedby");
      else el.setAttribute("aria-describedby", note.id);
    }
    overlay.focus({ preventScroll: true });
  }

  for (const el of behind) el.inert = true;
  overlay.focus({ preventScroll: true });
  overlay.onkeydown = event => {
    if (event.key === "Escape" && !busy) openArticle();
  };

  async function requestAd() {
    try {
      // The local preview never requests live inventory. Both answers use the same slot.
      if (window.googletag || /^(www\.)?therainbowhub\.com$/.test(location.hostname)) {
        return await reward(null, {
          requireClose: true,
          onVisible: () => {
            overlay.classList.add("ad-visible");
            if (step !== "age" || trackedStart) return;
            window.initMetaPixel();
            trackedStart = true;
            window.fbq("trackCustom", "QuizStart");
            console.log("[QuizStart] Opening ad started; Meta event queued.");
          },
        });
      }
    } catch (error) {
      console.warn("Beach ad unavailable", error);
      return "unavailable";
    } finally {
      overlay.classList.remove("ad-visible");
    }
  }

  async function unlock(button) {
    if (busy) return;
    busy = true;
    const label = button.textContent;
    status.textContent = "";
    for (const el of buttons) el.disabled = true;
    let outcome;
    if (step !== "secret") {
      button.textContent = "Loading…";
      outcome = await requestAd();
      button.textContent = label;
    }
    if (outcome !== "cancelled") {
      overlay.classList.add("next-loading");
      status.textContent = step === "company" ? "Loading article…" : "Loading next question…";
      await new Promise(resolve => setTimeout(resolve, 550));
      status.textContent = "";
      overlay.classList.remove("next-loading");
    }
    for (const el of buttons) el.disabled = false;
    busy = false;
    if (outcome === "cancelled") {
      status.textContent = "Ad closed early. Try again to continue.";
      button.focus({ preventScroll: true });
    } else if (step === "age") {
      followUp("secret", "Would You Visit A Beach With A Hidden Secret?", "I’M CURIOUS");
    } else if (step === "secret") {
      followUp("company", "Would You Go Here With Someone Special?", "I’D GO SOLO");
    } else {
      openArticle();
    }
  }
  for (const button of buttons) button.onclick = () => unlock(button);
}
