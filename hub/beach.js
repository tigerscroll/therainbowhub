import { reward } from "./reward.js?v=16";

const root = document.documentElement;
const richAdsId = beachClickId();

function beachClickId() {
  if (!/^(www\.)?therainbowhub\.com$/.test(location.hostname) ||
      !/^\/beach\/?$/.test(location.pathname)) return;
  const params = new URLSearchParams(location.search);
  if (params.getAll("utm_source").length !== 1 ||
      params.get("utm_source").toLowerCase() !== "ra") return;
  const ids = params.getAll("utm_ra_click_id");
  if (ids.length !== 1 || !/^[A-Za-z0-9._~+\/=:-]{1,512}$/.test(ids[0]) ||
      /^(click_?id|null|undefined)$/i.test(ids[0])) return;
  return ids[0];
}

// Remember only a digest, not the click ID or the visitor's answer. Serialise
// updates across tabs so a duplicate landing can't queue a second conversion.
async function richAdsStart(id) {
  if (navigator.globalPrivacyControl) return;
  const key = "beach.richads.starts";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
  const hash = btoa(String.fromCharCode(...new Uint8Array(digest)));
  const send = () => {
    const now = Date.now();
    try {
      const recent = JSON.parse(localStorage.getItem(key) || "{}");
      for (const k of Object.keys(recent)) if (recent[k] <= now) delete recent[k];
      if (recent[hash] > now) return;
      recent[hash] = now + 30 * 86400000;
      localStorage.setItem(key, JSON.stringify(recent));
    } catch {
      // Private browsing may only allow the per-page trackedStart guard.
    }
    const url = new URL("https://us.ahows.co/log?action=conversion");
    url.searchParams.set("key", id);
    console.info("[QuizStart] RichAds conversion requested.");
    return fetch(url, {
      mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer",
      cache: "no-store", keepalive: true,
    });
  };
  return navigator.locks ? navigator.locks.request(key, send) : send();
}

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
  const meter = overlay.querySelector("#beach-meter");
  const note = document.querySelector("#beach-note");
  const status = overlay.querySelector("[role=status]");
  const target = warmup.length ? "challenge" : "article";
  let promptIndex = 0;
  let completedAds = 0;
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
            if (completedAds || promptIndex || trackedStart) return;
            trackedStart = true;
            if (richAdsId) {
              void richAdsStart(richAdsId).catch(() =>
                console.warn("[QuizStart] RichAds request failed."));
            }
            window.initMetaPixel();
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
    const finalStep = warmup.length
      ? promptIndex === warmup.length
      : completedAds + 1 === meter.max;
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
      completedAds++;
    }
    overlay.classList.add("next-loading");
    status.textContent = finalStep ? `Opening ${target}…` : "Loading next step…";
    await new Promise(resolve => setTimeout(resolve, 550));
    if (finalStep) return complete();
    status.textContent = "";
    overlay.classList.remove("next-loading");
    busy = false;
    if (promptIndex < warmup.length) return showPrompt();
    options.hidden = true;
    const remaining = meter.max - completedAds;
    title.textContent = remaining === 1 ? "Almost there!" : "Great start!";
    meter.value = completedAds;
    progress.querySelector("label").textContent = `${Math.round(meter.position * 100)}% complete`;
    progress.hidden = false;
    next.hidden = false;
    note.textContent = remaining === 1
      ? "Watch one more short ad to unlock the article."
      : `Watch ${remaining} more short ads to unlock the article.`;
    overlay.classList.remove("warmup");
    overlay.classList.add("has-progress");
    next.disabled = false;
    next.focus({ preventScroll: true });
  }
  for (const button of buttons) button.onclick = unlock;
}
