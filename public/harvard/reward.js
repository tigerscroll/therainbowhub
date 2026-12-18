// Load the site's Meta pixel only when the first rewarded ad actually opens.
function trackFirstAd() {
  if (history.state?.harvardQuizStart) return;
  try {
    if (!window.fbq) {
      const fbq = window.fbq = function () {
        if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
        else fbq.queue.push(arguments);
      };
      window._fbq ||= fbq;
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = "2.0";
      fbq.queue = [];
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(script);
      fbq("init", "843363384736830");
    }
    window.fbq("trackCustom", "QuizStart");
    history.replaceState({...history.state, harvardQuizStart: true}, "");
    console.log("[QuizStart] First rewarded ad started; Meta event queued.");
  } catch (error) {
    console.warn("[QuizStart] Meta tracking failed.", error);
  }
}

// Only one full-page slot can be pending or visible, including during a double tap.
let active;

export function preloadReward() {
  if (active) return active;
  const gpt = window.googletag ||= {cmd: []};
  const handlers = {};
  let service, slot, ready, dialog, poll, timer, resolve;
  let granted = false, showing = false, done = false;
  const result = new Promise(r => { resolve = r; });
  const request = active = {show};

  function timeout(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => finish(null), ms);
  }
  function cancel() {
    if (!dialog.open) finish(false);
  }
  function finish(value) {
    if (done) return;
    done = true;
    clearTimeout(poll);
    clearTimeout(timer);
    dialog?.removeEventListener("close", cancel);
    if (dialog?.open) dialog.close();
    for (const [name, fn] of Object.entries(handlers)) service.removeEventListener(name, fn);
    if (slot) gpt.destroySlots([slot]);
    active = null;
    resolve(value);
  }
  function listen(name, callback) {
    handlers[name] = event => {
      if (!done && event.slot === slot) callback(event);
    };
    service.addEventListener(name, handlers[name]);
  }

  // A tap can arrive before or after GPT reports that the ad is ready.
  function show(target) {
    if (!done && !dialog) {
      dialog = target;
      dialog.addEventListener("close", cancel);
      timeout(12000);
      showIfReady();
    }
    return result;
  }
  function showIfReady() {
    if (done || showing || !ready || !dialog?.open) return;
    showing = true;
    dialog.removeEventListener("close", cancel);
    dialog.close();
    timeout(180000);
    try {
      if (ready.makeRewardedVisible() !== true) return finish(null);
    } catch { return finish(null); }
    trackFirstAd();
    const sendTo = "AW-18146485081/0p8ACLL9tv4cENnG9cxD";
    try {
      window.gtag("event", "conversion", {
        send_to: sendTo,
        transaction_id: "",
        event_callback: () => console.log("[RewardedAd] Google Ads conversion callback fired.", sendTo)
      });
      console.log("[RewardedAd] Ad started; Google Ads conversion queued.", sendTo);
    } catch (error) {
      console.warn("[RewardedAd] Ad started; Google Ads conversion tracking failed.", error);
    }
  }

  timeout(60000);
  gpt.cmd.push(function requestWhenReady() {
    if (done) return;
    // Assertive Yield enables PubAds after GPT's command queue opens.
    if (!gpt.pubadsReady) {
      poll = setTimeout(requestWhenReady, 50);
      return;
    }
    try {
      service = gpt.pubads();
      const manualLoad = gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad
        ?? service.isInitialLoadDisabled?.();
      slot = gpt.defineOutOfPageSlot("/22677279144/rewarded", gpt.enums.OutOfPageFormat.REWARDED);
      if (!slot) return finish(null);
      slot.addService(service);
      listen("slotRenderEnded", event => { if (event.isEmpty && !showing) finish(null); });
      listen("rewardedSlotGranted", () => { if (showing) granted = true; });
      listen("rewardedSlotClosed", () => finish(granted));
      listen("rewardedSlotReady", event => {
        if (ready) return;
        ready = event;
        // Discard unused inventory; a later tap can request a fresh slot.
        if (!dialog) timeout(90000);
        showIfReady();
      });
      gpt.display(slot);
      if (manualLoad && !done && !ready) service.refresh([slot]);
    } catch { finish(null); }
  });
  return request;
}

export async function reward(dialog) {
  if (!dialog.open) return false;
  const value = await preloadReward().show(dialog);
  if (value === null) throw new Error("Unavailable");
  return value;
}
