import { reward } from "./reward.js?v=12";

const gate = document.querySelector("#beach-gate");
const buttons = gate.querySelectorAll("button");
const dialog = document.querySelector("dialog");
const key = `hub:${gate.dataset.guide}:v1`;
const directory = gate.dataset.guide === "article";
const requiredAds = Number(gate.dataset.ads);
// History restores a reload, but a full-screen ad can replace it mid-flow.
// This page's own count is authoritative until the next navigation.
const savedAds = directory ? history.state?.directoryAds : 0;
let directoryAds = Number.isInteger(savedAds) && savedAds > 0 && savedAds <= requiredAds ? savedAds : 0;
const inCollection = document.body.classList.contains("gallery-guide");
const collectionOpen = inCollection && document.documentElement.classList.contains("portal-open");

// Keep attribution and custom parameters; only the popup and slide are local.
function campaignLink(path) {
  const url = new URL(path, location.origin);
  for (const [name, value] of new URLSearchParams(location.search)) {
    if (!/^(flow|slide)$/i.test(name)) url.searchParams.append(name, value);
  }
  return url;
}

function directoryLink() {
  const target = campaignLink("/article");
  target.hash = "pick=" + crypto.randomUUID();
  return target;
}

function addPortalReturn() {
  const link = document.createElement("a");
  link.href = directoryLink();
  link.className = "btn portal-return";
  link.textContent = "Back to Articles";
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
  indexLink.href = collectionOpen ? directoryLink() : campaignLink("/article");
  indexLink.textContent = "All articles";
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
    next.textContent = current === slides.length ? "Back to Articles" : "Next Slide";
    next.classList.toggle("portal-return", current === slides.length);
  }
  function advance() {
    if (collectionOpen) history.replaceState({ ...history.state, pickedArticle: location.pathname }, "");
    render();
    article.scrollIntoView({ block: "start", behavior: "instant" });
  }
  // Keep interactive state while paging.
  if (window.navigation && window.NavigateEvent?.prototype.intercept) {
    window.navigation.addEventListener("navigate", event => {
      if (!event.canIntercept || !["push", "replace"].includes(event.navigationType)) return;
      const url = new URL(event.destination.url);
      if (url.href === location.href || url.pathname !== location.pathname ||
          ![prev.href, next.href].includes(url.href)) return;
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

function showProgress() {
  const button = buttons[0];
  const title = gate.querySelector("h2");
  const note = gate.querySelector("#note");
  const remaining = requiredAds - directoryAds;
  const last = remaining === 1;
  title.textContent = last ? "Almost There!" : "Great Start!";
  button.firstChild.textContent = last ? "Watch Final Ad" : "Watch Next Ad";
  note.textContent = last
    ? "One last short ad to open the article list."
    : `${remaining} more short ads to open the article list.`;
  if (!gate.querySelector(".unlock-meter")) {
    title.after(note);
    button.parentElement.classList.add("unlocking");
    button.insertAdjacentHTML("beforebegin", `
      <div class="unlock-label" aria-live="polite"><strong></strong><span></span></div>
      <div class="unlock-meter" role="progressbar" aria-label="Opening ads completed" aria-valuemin="0" aria-valuemax="${requiredAds}">${"<i></i>".repeat(requiredAds)}</div>
    `);
  }
  const meter = gate.querySelector(".unlock-meter");
  gate.querySelector(".unlock-label strong").textContent = `${directoryAds} of ${requiredAds} ads complete`;
  gate.querySelector(".unlock-label span").textContent = Math.round(directoryAds / requiredAds * 100) + "%";
  meter.setAttribute("aria-valuenow", directoryAds);
  Array.from(meter.children).forEach((step, i) => step.classList.toggle("complete", i < directoryAds));
  gate.scrollIntoView({ block: "start", behavior: "instant" });
}

function showDirectory() {
  document.documentElement.classList.remove("quiz-campaign");
  const grid = document.querySelector(".portal-grid");
  const choices = grid.querySelectorAll("button");
  const enable = () => choices.forEach(button => button.disabled = false);
  enable();
  window.addEventListener("pageshow", event => {
    if (event.persisted) enable();
  });
  grid.addEventListener("click", async event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    choices.forEach(choice => choice.disabled = true);
    if (!await watch(document.querySelector(".pick-bottom [role=status]"))) return enable();
    const target = campaignLink("/" + button.dataset.item);
    target.hash = "selected=" + crypto.randomUUID();
    location.assign(target);
  });
}

async function watch(message) {
  message.textContent = "";
  let outcome;
  try {
    dialog.showModal();
    outcome = await reward(dialog, window.trackQuizStart, { requireClose: true });
  } catch (error) {
    console.warn("Guide ad unavailable", error);
  } finally {
    if (dialog.open) dialog.close();
  }
  if (outcome !== "granted") {
    message.textContent = outcome === "cancelled"
      ? "Ad not completed. Please try again."
      : "No ad available right now. Please try again later.";
    return false;
  }
  return true;
}

async function watchAd(event) {
  if (buttons[0].disabled || !gate.isConnected) return;
  const message = event.currentTarget.closest(".cover").querySelector("[role=status]");
  for (const control of buttons) control.disabled = true;
  const granted = await watch(message);
  for (const control of buttons) control.disabled = false;
  if (directory) {
    if (granted) directoryAds++;
    if (directoryAds) {
      try {
        history.replaceState({ ...history.state, directoryAds }, "", campaignLink("/article"));
      } catch { /* A blocked history write must not cost a completed reward. */ }
    }
    if (!granted) return;
    return directoryAds < requiredAds ? showProgress() : unlock();
  }
  if (!granted) return;
  try { sessionStorage.setItem(key, "1"); } catch {}
  unlock();
}

// Only standalone guides remember an unlock. A new portal visit always starts here.
let standaloneOpen = false;
if (!directory && !collectionOpen) {
  try { standaloneOpen = Number(sessionStorage.getItem(key)) >= 1; } catch {}
}
if (collectionOpen || standaloneOpen || directoryAds === requiredAds) unlock();
else {
  if (directoryAds) showProgress();
  const targets = gate.querySelectorAll(directory ? ".start" : ".cover");
  for (const target of targets) target.addEventListener("click", watchAd);
}
