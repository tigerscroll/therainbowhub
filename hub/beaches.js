import { reward } from "./reward.js?v=12";

const gate = document.querySelector("#beach-gate");
const buttons = gate.querySelectorAll("button");
const dialog = document.querySelector("dialog");
const key = `hub:${gate.dataset.guide}:v1`;
const displayUnit = "/22677279144/display";
const directory = gate.dataset.guide === "article";
const inCollection = document.body.classList.contains("gallery-guide");
const directoryKey = "hub:article:v1";
let collectionOpen = false;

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

function allowInterstitialOn(selector) {
  for (const a of document.links) {
    if (!a.matches(selector)) a.setAttribute("data-google-interstitial", "false");
  }
  prepareInterstitial();
}

// Forward campaign fields, not the popup variant, ad IDs or slide number.
function campaignLink(path) {
  const url = new URL(path, location.origin);
  for (const [name, value] of new URLSearchParams(location.search)) {
    if (/^utm/i.test(name)) url.searchParams.append(name, value);
  }
  return url;
}

function showDirectory() {
  for (const entry of document.querySelectorAll(".article-directory .entry")) {
    entry.href = campaignLink(entry.href);
  }
  allowInterstitialOn(".article-directory .entry");
}

function showGallery() {
  const article = document.getElementById("beach-guide");
  const rest = document.getElementById("guide-rest");
  const slides = [[article.querySelector(".lead")]];
  // Keep the intro with the first photo or interactive tool. Only top-level
  // headings start a section: captions and quiz questions stay with their parent.
  for (const block of rest.children) {
    if (block.matches("h2") || (block.matches("figure") && block !== rest.firstElementChild)) {
      slides.push([]);
    }
    slides.at(-1).push(block);
  }

  const bar = document.createElement("div");
  bar.className = "slide-bar";
  bar.innerHTML = '<span class="label" aria-live="polite"></span><a class="more"></a>';
  const indexLink = bar.querySelector("a");
  indexLink.href = collectionOpen ? campaignLink("/article") : "/guides";
  indexLink.textContent = collectionOpen ? "All articles" : "All guides";
  article.prepend(bar);
  const controls = document.createElement("nav");
  controls.className = "slide-controls";
  controls.setAttribute("aria-label", "Article slides");
  controls.innerHTML = '<a class="more" rel="prev">← Previous</a><a class="btn guide-continue" rel="next">Next Slide</a>';
  const [prev, next] = controls.children;
  article.append(controls);

  function slideUrl(number) {
    const url = new URL(location.href);
    url.hash = "";
    if (number === 1) url.searchParams.delete("slide");
    else url.searchParams.set("slide", number);
    return url.href;
  }
  function render() {
    const n = Number(new URLSearchParams(location.search).get("slide"));
    const current = Number.isInteger(n) && n > 0 && n <= slides.length ? n : 1;
    slides.forEach((blocks, i) => {
      for (const block of blocks) block.hidden = i + 1 !== current;
    });
    bar.firstChild.textContent = `Slide ${current} of ${slides.length}`;
    prev.hidden = current === 1;
    prev.href = slideUrl(Math.max(1, current - 1));
    next.href = current === slides.length ? indexLink.href : slideUrl(current + 1);
    next.textContent = current === slides.length ? indexLink.textContent : "Next Slide";
  }
  function advance() {
    render();
    article.scrollIntoView({ block: "start", behavior: "instant" });
  }
  // Keep the current display creative and interactive state while paging.
  if (window.navigation && window.NavigateEvent?.prototype.intercept) {
    window.navigation.addEventListener("navigate", event => {
      if (!event.canIntercept || !["push", "replace"].includes(event.navigationType)) return;
      const url = new URL(event.destination.url);
      if (url.pathname !== location.pathname || ![prev.href, next.href].includes(url.href)) return;
      event.intercept({ scroll: "manual", handler: advance });
    });
  } else {
    controls.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link || link.pathname !== location.pathname ||
          event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      history.pushState(null, "", link.href);
      advance();
    });
  }
  window.addEventListener("popstate", render);
  render();
  allowInterstitialOn(".slide-controls [rel=next]");
}

function unlock(justRewarded = false) {
  gate.remove();
  document.body.classList.remove("quiz");
  if (justRewarded) showArticleAd();
  window.scrollTo(0, 0);
  if (directory) return showDirectory();
  if (!/utm/i.test(location.search)) return;
  if (inCollection) return showGallery();

  // Keep the link eligible for GPT, but handle its destination in this document.
  const rest = document.getElementById("guide-rest");
  const link = document.createElement("a");
  link.className = "btn guide-continue";
  link.href = location.pathname;
  link.textContent = "Continue Reading";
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
  allowInterstitialOn(".guide-continue");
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
  collectionOpen = inCollection && sessionStorage.getItem(directoryKey) === "1";
  unlocked = Number.isInteger(saved) && saved >= 1;
} catch {
  // Same-origin directory links stay usable when tab storage is disabled.
  const source = document.referrer && new URL(document.referrer);
  collectionOpen = inCollection && source && source.origin === location.origin && source.pathname === "/article";
}
if (unlocked || collectionOpen) unlock();
else for (const card of gate.querySelectorAll(".cover")) card.addEventListener("click", watchAd);
