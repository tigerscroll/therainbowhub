import { reward } from "./reward.js?v=12";

const gate = document.querySelector("#beach-gate");
const buttons = gate.querySelectorAll("button");
const dialog = document.querySelector("dialog");
const key = `hub:${gate.dataset.guide}:v1`;
const required = Number(gate.dataset.ads || 1);
let completed = 0;
const directory = gate.dataset.guide === "article";
const inCollection = document.body.classList.contains("gallery-guide");
const directoryKey = "hub:article:v1";
let collectionOpen = false;

// Forward campaign fields, not the popup variant, ad IDs or slide number.
function campaignLink(path) {
  const url = new URL(path, location.origin);
  for (const [name, value] of new URLSearchParams(location.search)) {
    if (/^utm/i.test(name)) url.searchParams.append(name, value);
  }
  return url;
}

function showDirectory() {
  const entries = document.querySelectorAll(".article-directory .entry");
  for (const entry of entries) entry.href = campaignLink(entry.href);
  function updateReadCount() {
    let count = 0;
    for (const entry of entries) {
      let read = false;
      try { read = sessionStorage.getItem("hub:read:" + entry.dataset.item) === "1"; } catch {}
      if (read) count++;
      entry.classList.toggle("read", read);
      entry.querySelector("b").textContent = read ? "✓" : "→";
    }
    document.getElementById("read-count").textContent = `${count} of ${entries.length} read`;
  }
  updateReadCount();
  window.addEventListener("pageshow", updateReadCount);
}

function finishArticle() {
  try {
    sessionStorage.setItem("hub:read:" + gate.dataset.guide, "1");
    // A reader who unlocked a standalone campaign can enter the portal too.
    sessionStorage.setItem(directoryKey, "1");
  } catch { /* Storage is optional. */ }
}

function addPortalReturn() {
  const link = document.createElement("a");
  link.href = campaignLink("/article");
  link.className = "btn portal-return";
  link.textContent = "Back to Articles";
  link.addEventListener("click", finishArticle);
  document.getElementById("beach-guide").append(link);
}

function showGallery() {
  const article = document.getElementById("beach-guide");
  const rest = document.getElementById("guide-rest");
  const slides = [[article.querySelector(".lead")]];
  // Keep the intro with the first photo and each caption with its image.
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
  indexLink.href = campaignLink("/article");
  indexLink.textContent = "All articles";
  indexLink.addEventListener("click", () => {
    try { sessionStorage.setItem(directoryKey, "1"); } catch {}
  });
  article.prepend(bar);
  const controls = document.createElement("nav");
  controls.className = "slide-controls";
  controls.setAttribute("aria-label", "Article slides");
  controls.innerHTML = '<a class="more" rel="prev">← Previous</a><a class="btn guide-continue" rel="next">Next Slide</a>';
  const [prev, next] = controls.children;
  next.addEventListener("click", () => {
    if (next.href === indexLink.href) finishArticle();
  });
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
    next.textContent = current === slides.length ? "Back to Articles" : "Next Slide";
    next.classList.toggle("portal-return", current === slides.length);
  }
  function advance() {
    render();
    article.scrollIntoView({ block: "start", behavior: "instant" });
  }
  // Keep interactive state while paging.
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
}

function unlock() {
  gate.remove();
  document.body.classList.remove("quiz");
  window.scrollTo(0, 0);
  if (directory) return showDirectory();
  if (!/utm/i.test(location.search)) {
    if (collectionOpen) addPortalReturn();
    return;
  }
  if (inCollection) return showGallery();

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
}

function showSecondStep() {
  document.documentElement.classList.remove("beach-poll");
  const card = gate.querySelector("#beach-unlock");
  const button = card.querySelector("button");
  button.textContent = "Continue";
  button.insertAdjacentHTML("beforebegin", `
    <strong class="halfway-label">50% unlock complete</strong>
    <div class="meter halfway" role="progressbar" aria-label="Ads completed" aria-valuenow="1" aria-valuemax="2"><i></i></div>
  `);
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
    outcome = await reward(dialog, window.trackQuizStart, { requireClose: true });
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
  completed++;
  try {
    sessionStorage.setItem(key, String(completed));
  } catch { /* Keep progress in memory when storage is unavailable. */ }
  if (completed < required) showSecondStep();
  else unlock();
}

try {
  // Previous multi-ad flows also stored the number of completed ads.
  const saved = Number(sessionStorage.getItem(key));
  collectionOpen = inCollection && sessionStorage.getItem(directoryKey) === "1";
  if (Number.isInteger(saved) && saved > 0) completed = saved;
} catch {
  // Same-origin directory links stay usable when tab storage is disabled.
  const source = document.referrer && new URL(document.referrer);
  collectionOpen = inCollection && source && source.origin === location.origin && source.pathname === "/article";
}
if (completed >= required || collectionOpen) unlock();
else {
  if (completed) showSecondStep();
  for (const card of gate.querySelectorAll(".cover")) card.addEventListener("click", watchAd);
}
