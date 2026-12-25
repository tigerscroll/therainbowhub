// Only one full-page slot can be pending or visible, including during a double tap.
let active;

export function preloadReward({ requireClose = false, adUnit = "/22677279144/rewarded" } = {}) {
  if (active) return active;
  const gpt = (window.googletag ||= { cmd: [] });
  const handlers = {};
  let service, slot, ready, dialog, poll, timer, resolve, onStart;
  let requested = false,
    granted = false,
    showing = false,
    done = false;
  const result = new Promise((r) => {
    resolve = r;
  });
  const request = (active = {
    show,
    discard() {
      if (!showing) finish(false);
    },
  });

  function timeout(ms) {
    clearTimeout(timer);
    // A missing close event must never count toward a multi-ad unlock.
    timer = setTimeout(() => finish(showing ? granted && !requireClose : null), ms);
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
    for (const [name, fn] of Object.entries(handlers))
      service.removeEventListener(name, fn);
    if (slot) gpt.destroySlots([slot]);
    active = null;
    resolve(value);
  }
  function listen(name, callback) {
    handlers[name] = (event) => {
      if (!done && event.slot === slot) callback(event);
    };
    service.addEventListener(name, handlers[name]);
  }

  // A tap can arrive before or after GPT reports that the ad is ready.
  function show(target, started) {
    if (!done && !requested) {
      requested = true;
      dialog = target;
      onStart = started;
      dialog?.addEventListener("close", cancel);
      timeout(12000);
      showIfReady();
    }
    return result;
  }
  function showIfReady() {
    // Inline loading has no dialog. A preloaded slot still needs an explicit show().
    if (done || showing || !requested || !ready || (dialog && !dialog.open)) return;
    showing = true;
    dialog?.removeEventListener("close", cancel);
    dialog?.close();
    timeout(180000);
    try {
      if (ready.makeRewardedVisible() !== true) return finish(null);
    } catch {
      return finish(null);
    }
    onStart?.();
    if (typeof window.gtag !== "function") return;
    const sendTo = "AW-18146485081/0p8ACLL9tv4cENnG9cxD";
    try {
      window.gtag("event", "conversion", {
        send_to: sendTo,
        transaction_id: "",
        event_callback: () =>
          console.log(
            "[RewardedAd] Google Ads conversion callback fired.",
            sendTo,
          ),
      });
      console.log(
        "[RewardedAd] Ad started; Google Ads conversion queued.",
        sendTo,
      );
    } catch (error) {
      console.warn(
        "[RewardedAd] Ad started; Google Ads conversion tracking failed.",
        error,
      );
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
      const manualLoad =
        gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad ??
        service.isInitialLoadDisabled?.();
      slot = gpt.defineOutOfPageSlot(
        adUnit,
        gpt.enums.OutOfPageFormat.REWARDED,
      );
      if (!slot) return finish(null);
      slot.addService(service);
      listen("slotRenderEnded", (event) => {
        if (event.isEmpty && !showing) finish(null);
      });
      listen("rewardedSlotGranted", () => {
        if (showing) granted = true;
      });
      listen("rewardedSlotClosed", () => finish(granted));
      listen("rewardedSlotReady", (event) => {
        if (ready) return;
        ready = event;
        // Discard unused inventory; a later tap can request a fresh slot.
        if (!requested) timeout(90000);
        showIfReady();
      });
      gpt.display(slot);
      if (manualLoad && !done && !ready) service.refresh([slot]);
    } catch {
      finish(null);
    }
  });
  return request;
}

export async function reward(dialog, onStart, options) {
  if (dialog && !dialog.open) return "cancelled";
  const value = await preloadReward(options).show(dialog, onStart);
  if (value === null) return "unavailable";
  return value ? "granted" : "cancelled";
}
