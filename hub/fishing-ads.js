(() => {
  const path = "/22677279144/display";
  const placements = new Map();
  let anchor, service, timer, screen;

  function rendered({ slot, isEmpty }) {
    const box = placements.get(slot);
    if (box) box.hidden = isEmpty;
  }

  function display(slots, refresh = []) {
    const gpt = window.googletag;
    for (const slot of slots) gpt.display(slot);
    const manual = gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad
      ?? service.isInitialLoadDisabled?.();
    if (manual) refresh.push(...slots);
    if (refresh.length) service.refresh(refresh);
  }

  function advance(refreshFooter = true) {
    if (!service || !screen) return;
    const refresh = refreshFooter && anchor ? [anchor] : [];
    const fits = screen.clientWidth >= 336;
    if (placements.size || !fits) {
      for (const box of placements.values()) box.hidden = !fits;
      if (fits) refresh.push(...placements.keys());
      if (refresh.length) service.refresh(refresh);
      return;
    }
    const prompt = screen.querySelector(".prompt");
    const choices = screen.querySelector(".choices");
    for (const position of ["above", "below", "next"]) {
      const box = document.createElement("div");
      box.className = "fishing-ad";
      box.id = "fish-" + position;
      const slot = window.googletag.defineSlot(path, [[336, 280]], box.id);
      if (!slot) continue;
      if (position === "above") prompt.before(box);
      else if (position === "below") prompt.after(box);
      else choices.after(box);
      slot.addService(service);
      placements.set(slot, box);
    }
    display([...placements.keys()], refresh);
  }

  function start() {
    const current = document.querySelector("#exam[data-direct] .question");
    if (!current) return;
    screen = current;
    const gpt = window.googletag ||= { cmd: [] };
    const deadline = Date.now() + 12000;
    gpt.cmd.push(function ready() {
      if (screen !== current || !current.isConnected || Date.now() > deadline) return;
      // The publisher tag owns service activation and initial loading.
      if (!gpt.pubadsReady) {
        timer = setTimeout(ready, 100);
        return;
      }
      service = gpt.pubads();
      service.addEventListener("slotRenderEnded", rendered);
      anchor = gpt.defineOutOfPageSlot(path, gpt.enums.OutOfPageFormat.BOTTOM_ANCHOR);
      if (anchor) {
        anchor.addService(service);
        display([anchor]);
      }
      // A fast player may already have moved past question one.
      if (current.querySelector(".past")) advance(false);
    });
  }

  function clear() {
    clearTimeout(timer);
    screen = null;
    if (!service) return;
    service.removeEventListener("slotRenderEnded", rendered);
    const slots = [...placements.keys()];
    if (anchor) slots.push(anchor);
    if (slots.length) window.googletag.destroySlots(slots);
    placements.clear();
    service = anchor = null;
  }

  window.fishingAds = { start, advance, clear };
  start();
})();
