(() => {
  const path = "/22677279144/display";
  let anchor, inline, box, service, timer, screen;

  function rendered({ slot, isEmpty, size }) {
    if (!inline || slot !== inline) return;
    box.hidden = isEmpty;
    if (size?.[1]) box.style.minHeight = size[1] + "px";
    const next = screen.querySelector('[data-action="next"]');
    if (next && next.getBoundingClientRect().bottom > innerHeight - 120)
      next.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  function display(slots, refresh = []) {
    const gpt = window.googletag;
    for (const slot of slots) gpt.display(slot);
    const manual = gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad
      ?? service.isInitialLoadDisabled?.();
    if (manual) refresh.push(...slots);
    if (refresh.length) service.refresh(refresh);
  }

  function advance() {
    if (!service || !screen) return;
    if (box) box.hidden = false;
    const slots = [inline, anchor].filter(Boolean);
    if (slots.length) service.refresh(slots);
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
      const sizes = [[336, 280], [300, 250], [300, 600]].filter(([width]) => width <= current.clientWidth);
      if (sizes.length) {
        inline = gpt.defineSlot(path, sizes, "fish-next");
        if (inline) {
          box = document.createElement("div");
          box.className = "fishing-ad";
          box.id = "fish-next";
          current.querySelector(".choices").after(box);
        }
      }
      const slots = [anchor, inline].filter(Boolean);
      for (const slot of slots) slot.addService(service);
      display(slots);
    });
  }

  function clear() {
    clearTimeout(timer);
    screen = null;
    if (!service) return;
    service.removeEventListener("slotRenderEnded", rendered);
    const slots = [anchor, inline].filter(Boolean);
    if (slots.length) window.googletag.destroySlots(slots);
    box?.remove();
    service = anchor = inline = box = null;
  }

  window.fishingAds = { start, advance, clear };
  start();
})();
