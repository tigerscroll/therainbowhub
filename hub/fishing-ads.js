(() => {
  const sizes = [[336, 280], [300, 250], [320, 100], [300, 100], [320, 50], [300, 50]];
  const placements = new Map();
  let activePrompt, service, timer;

  function rendered({ slot, isEmpty }) {
    const box = placements.get(slot);
    if (box) box.hidden = isEmpty;
  }

  function advance(prompt) {
    if (activePrompt === prompt) {
      if (placements.size) {
        for (const box of placements.values()) box.hidden = false;
        service.refresh([...placements.keys()]);
      }
      return;
    }
    activePrompt = prompt;
    const gpt = window.googletag ||= { cmd: [] };
    const deadline = Date.now() + 12000;
    gpt.cmd.push(function ready() {
      if (activePrompt !== prompt || !prompt.isConnected || Date.now() > deadline) return;
      // The site publisher tag owns service activation and initial loading.
      if (!gpt.pubadsReady) {
        timer = setTimeout(ready, 100);
        return;
      }
      service = gpt.pubads();
      service.addEventListener("slotRenderEnded", rendered);
      for (const position of ["above", "below"]) {
        const box = document.createElement("div");
        box.className = "fishing-ad";
        box.id = "fish-" + position;
        const fits = sizes.filter(([width, height]) =>
          width <= prompt.parentElement.clientWidth && (position === "below" || height <= 100));
        if (!fits.length) continue;
        const slot = gpt.defineSlot("/22677279144/display", fits, box.id);
        if (!slot) continue;
        if (position === "above") prompt.before(box);
        else prompt.after(box);
        slot.addService(service);
        placements.set(slot, box);
      }
      const slots = [...placements.keys()];
      for (const slot of slots) gpt.display(slot);
      const manual = gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad
        ?? service.isInitialLoadDisabled?.();
      if (manual && slots.length) service.refresh(slots);
    });
  }

  function clear() {
    clearTimeout(timer);
    activePrompt = null;
    if (!service) return;
    service.removeEventListener("slotRenderEnded", rendered);
    if (placements.size) window.googletag.destroySlots([...placements.keys()]);
    placements.clear();
    service = null;
  }

  window.fishingAds = { advance, clear };
})();
