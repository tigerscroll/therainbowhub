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

export function reward(dialog) {
  return new Promise((resolve, reject) => {
    const gpt = window.googletag ||= {cmd: []};
    let service, slot, granted = false, done = false, showing = false;
    const handlers = {};
    // A queued close from the previous slot must not cancel the next request.
    const cancel = () => { if (!dialog.open) finish(false); };
    let readyTimer;
    let timer = setTimeout(() => finish(null), 12000);
    dialog.addEventListener("close", cancel);
    function finish(value) {
      if (done) return;
      done = true;
      clearTimeout(readyTimer);
      clearTimeout(timer);
      dialog.removeEventListener("close", cancel);
      if (dialog.open) dialog.close();
      for (const [name, callback] of Object.entries(handlers)) service.removeEventListener(name, callback);
      if (slot) gpt.destroySlots([slot]);
      if (value === null) reject(new Error("Unavailable"));
      else resolve(value);
    }
    function listen(name, callback) {
      handlers[name] = event => {
        if (!done && event.slot === slot) callback(event);
      };
      service.addEventListener(name, handlers[name]);
    }
    gpt.cmd.push(function requestWhenReady() {
      if (done) return;
      // Assertive Yield configures and enables PubAds after GPT's command queue opens.
      if (!gpt.pubadsReady) {
        readyTimer = setTimeout(requestWhenReady, 50);
        return;
      }
      try {
        service = gpt.pubads();
        const manualLoad = gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad
          ?? service.isInitialLoadDisabled?.();
        slot = gpt.defineOutOfPageSlot("/22677279144/rewarded", gpt.enums.OutOfPageFormat.REWARDED);
        if (!slot) return finish(null);
        slot.addService(service);
        listen("slotRenderEnded", event => { if (event.isEmpty) finish(null); });
        listen("rewardedSlotGranted", () => { granted = true; });
        listen("rewardedSlotClosed", () => finish(granted));
        listen("rewardedSlotReady", event => {
          if (showing || !dialog.open) return;
          showing = true;
          clearTimeout(timer);
          dialog.removeEventListener("close", cancel);
          dialog.close();
          try {
            timer = setTimeout(() => finish(null), 180000);
            if (event.makeRewardedVisible() !== true) return finish(null);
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
        });
        gpt.display(slot);
        if (manualLoad && !done && !showing) service.refresh([slot]);
      } catch { finish(null); }
    });
  });
}
