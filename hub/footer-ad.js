// The preview server strips publisher tags. Leave its ad-free quiz mode intact.
if (window.googletag || document.querySelector('script[src$="/tag/js/gpt.js"]')) {
  const gpt = (window.googletag ||= { cmd: [] });
  gpt.cmd.push(() => {
    // Assertive Yield owns service activation, which can follow GPT's ready event.
    const deadline = Date.now() + 30000;
    function loadAnchor() {
      if (!gpt.pubadsReady) {
        if (Date.now() < deadline) setTimeout(loadAnchor, 150);
        return;
      }
      const slot = gpt.defineOutOfPageSlot(
        "/22677279144/display",
        gpt.enums.OutOfPageFormat.BOTTOM_ANCHOR,
      );
      if (!slot) return;
      const service = gpt.pubads();
      slot.addService(service);
      const manualLoad = gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad ??
        service.isInitialLoadDisabled?.();
      gpt.display(slot);
      // In manual mode display only registers the slot. Request it once.
      if (manualLoad) service.refresh([slot]);
      document.addEventListener("hub:reward-complete", () => {
        service.refresh([slot]);
      });
    }
    loadAnchor();
  });
}
