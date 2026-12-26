(() => {
  const root = document.getElementById("exam");
  const fishing = root.hasAttribute("data-direct");
  const bidderUrl = document.currentScript.dataset.bidder;
  const path = "/22677279144/display";
  let generation = 0;
  let anchor, inline, box, slotBox, service, timer, screen;
  let resize, mutations, frame, lastHeight;
  let auctionId = 0;
  const displayed = new Set();
  let placements = [];
  let clearUnits;
  let consent, resolveConsent, consentTimer, listenerId, consentRun = 0;

  // Keep one live TCF listener. A provisional string while the form is open
  // is not a decision. Only the auction, never the visitor, has a deadline.
  function waitForConsent() {
    if (consent) return consent;
    const run = ++consentRun;
    consent = new Promise(resolve => { resolveConsent = resolve; });
    function check() {
      const geo = window.ayManagerEnv?.geoInfo;
      const uk = geo?.country === "GB" || geo?.country === "UK";
      if (typeof window.__tcfapi !== "function") {
        if (!uk && geo?.country !== "CH" && geo?.isEEAOrUK === false) {
          resolveConsent({ ogury: true, gumgum: true });
          resolveConsent = null;
        } else consentTimer = setTimeout(check, 250);
        return;
      }
      try {
        window.__tcfapi("addEventListener", 2, (tc, ok) => {
          if (run !== consentRun) return;
          listenerId = tc?.listenerId ?? listenerId;
          if (!resolveConsent) {
            clearUnits?.();
            consent = new Promise(resolve => { resolveConsent = resolve; });
          }
          if (!ok) {
            consentTimer = setTimeout(check, 1000);
            return;
          }
          if (!tc || tc.cmpStatus === "error") return;
          if (tc.gdprApplies === false) {
            if (uk || geo?.isEEAOrUK) return;
          } else if (tc.gdprApplies !== true || !tc.tcString ||
            !["tcloaded", "useractioncomplete"].includes(tc.eventStatus)) return;
          const allowed = vendor => !tc.gdprApplies || (tc.vendor?.consents?.[vendor] === true
            && tc.purpose?.consents?.[1] === true && tc.purpose.consents[2] === true);
          resolveConsent({ tc, ogury: allowed(31), gumgum: allowed(61) });
          resolveConsent = null;
        });
      } catch {
        consentTimer = setTimeout(check, 1000);
      }
    }
    check();
    return consent;
  }

  function scheduleLayout() {
    if (!frame) frame = requestAnimationFrame(updateLayout);
  }

  function updateLayout() {
    frame = null;
    // Expanded creatives can extend past both the reported size and the slot's layout box.
    const bounds = box.getBoundingClientRect();
    let bottom = bounds.bottom;
    if (bounds.height) {
      for (const element of box.querySelectorAll("*"))
        bottom = Math.max(bottom, element.getBoundingClientRect().bottom);
    }
    const extra = Math.ceil(bottom - bounds.bottom);
    const height = Math.round(bounds.height) + extra;
    screen.style.setProperty("--ad-overhang", extra + "px");
    // Do not pull a reader back to Next for unrelated creative mutations.
    if (height === lastHeight) return;
    lastHeight = height;
    const next = screen.querySelector('[data-action="next"]');
    if (!next) return;
    const rect = next.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop || 0;
    const limit = top + (viewport?.height || innerHeight) - 160;
    if (rect.bottom > limit || rect.top < top)
      next.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  function observeCreative() {
    resize.disconnect();
    resize.observe(box);
    for (const element of box.querySelectorAll("*")) resize.observe(element);
    scheduleLayout();
  }

  function rendered({ slot, isEmpty, size }) {
    if (slot === anchor && !fishing) {
      const height = Math.max(Number(size?.[1]) || 0, parseFloat(getComputedStyle(document.body).paddingBottom) || 0);
      root.style.setProperty("--anchor-height", isEmpty ? "0px" : height + "px");
      root.dispatchEvent(new Event("anchorresize"));
      return;
    }
    if (!inline || slot !== inline) return;
    box.hidden = isEmpty;
    if (size?.[1]) slotBox.style.minHeight = size[1] + "px";
    if (!fishing) root.dispatchEvent(new Event("anchorresize"));
    scheduleLayout();
  }

  function display(slots, refresh = []) {
    const gpt = window.googletag;
    for (const slot of slots) gpt.display(slot);
    const manual = gpt.getConfig?.("disableInitialLoad")?.disableInitialLoad
      ?? service.isInitialLoadDisabled?.();
    // AY's display wrapper issues the initial request itself in automatic mode.
    if (manual && (fishing || gpt._wasInitialLoadDisabled !== false)) refresh.push(...slots);
    if (refresh.length) service.refresh(refresh);
  }

  async function requestQuizAds() {
    const id = ++auctionId;
    const slots = placements.map(p => p.slot);
    if (!slots.length) return;
    const decision = waitForConsent();
    const permissions = await decision;
    if (id !== auctionId) return;
    const allowed = permissions.ogury || (permissions.gumgum && anchor);
    let deadline;
    let target;
    try {
      if (allowed) target = await Promise.race([
        import(bidderUrl).then(bidder => {
          if (id !== auctionId || decision !== consent) return;
          clearUnits = bidder.clearUnits;
          return bidder.auction(placements, permissions);
        }),
        new Promise(resolve => { deadline = setTimeout(resolve, 2500); }),
      ]);
    } catch (err) {
      console.warn("[Quiz] Prebid unavailable; using Google demand.", err);
    } finally {
      clearTimeout(deadline);
    }
    if (id !== auctionId) return;
    if (decision !== consent) return requestQuizAds();
    if (!allowed) clearUnits?.();
    // Never reuse a previous question's bid on a timeout or no-fill.
    for (const slot of slots) {
      const keys = Object.keys(slot.getConfig("targeting").targeting || {}).filter(k => k.startsWith("hb_"));
      if (keys.length) slot.setConfig({ targeting: Object.fromEntries(keys.map(k => [k, null])) });
    }
    try { target?.(); } catch (err) { console.warn("[Quiz] Prebid targeting failed.", err); }
    // Reuse the landing anchor; only the inline slot is new on question one.
    const fresh = slots.filter(slot => !displayed.has(slot));
    display(fresh, slots.filter(slot => displayed.has(slot)));
    for (const slot of fresh) displayed.add(slot);
  }

  function advance() {
    if (!screen) return start();
    if (!service) return;
    if (box) box.hidden = false;
    if (!fishing) return requestQuizAds();
    const slots = [inline, anchor].filter(Boolean);
    if (slots.length) service.refresh(slots);
  }

  function start() {
    const question = root.querySelector(".question");
    const current = question || (bidderUrl && root.querySelector(".cover"));
    if (!current || screen === current) return;
    auctionId++;
    clearTimeout(timer);
    const run = ++generation;
    screen = current;
    const gpt = window.googletag ||= { cmd: [] };
    const deadline = Date.now() + 12000;
    gpt.cmd.push(function ready() {
      if (run !== generation || !current.isConnected || (fishing && Date.now() > deadline)) return;
      // The publisher tag owns service activation and initial loading.
      if (!gpt.pubadsReady) {
        timer = setTimeout(ready, 100);
        return;
      }
      if (!service) {
        service = gpt.pubads();
        service.addEventListener("slotRenderEnded", rendered);
        anchor = gpt.defineOutOfPageSlot(path, gpt.enums.OutOfPageFormat.BOTTOM_ANCHOR);
        anchor?.addService(service);
      }
      const sizes = fishing
        ? [[336, 280], [300, 250], [300, 600]].filter(([width]) => width <= current.clientWidth)
        : current.clientWidth >= 336 ? [[336, 280]] : current.clientWidth >= 300 ? [[300, 250]] : [];
      if (question && sizes.length) {
        const slotId = fishing ? "fish-next" : "intelligence-inline";
        inline = gpt.defineSlot(path, sizes, slotId);
        if (inline) {
          box = document.createElement("div");
          box.className = fishing ? "fishing-ad" : "intelligence-ad";
          slotBox = document.createElement("div");
          slotBox.id = slotId;
          box.append(slotBox);
          current.querySelector(fishing ? ".choices" : ".prompt").after(box);
          if (!fishing) {
            slotBox.style.minHeight = sizes[0][1] + "px";
            root.dispatchEvent(new Event("anchorresize"));
          }
          resize = new ResizeObserver(scheduleLayout);
          mutations = new MutationObserver(changes => {
            if (changes.some(change => change.type === "childList")) observeCreative();
            else scheduleLayout();
          });
          mutations.observe(box, { subtree: true, childList: true, attributes: true,
            attributeFilter: ["class", "style", "width", "height", "hidden"] });
          box.addEventListener("transitionend", scheduleLayout);
          observeCreative();
        }
      }
      inline?.addService(service);
      if (fishing) return display([anchor, inline].filter(Boolean));
      placements = [];
      if (inline) placements.push({ slot: inline, sizes });
      if (anchor) {
        const formats = (anchor.getSizes?.() || []).map(s => [s.getWidth?.(), s.getHeight?.()])
          .filter(([w, h]) => w >= 300 && w <= innerWidth && h >= 50 && h <= 100);
        placements.push({ slot: anchor, footer: true, sizes: formats.length ? formats : [[320, 50]] });
      }
      requestQuizAds();
    });
  }

  function clear() {
    generation++;
    auctionId++;
    consentRun++;
    clearTimeout(consentTimer);
    resolveConsent?.({});
    consent = resolveConsent = null;
    if (listenerId != null) {
      try { window.__tcfapi("removeEventListener", 2, () => {}, listenerId); } catch {}
      listenerId = null;
    }
    displayed.clear();
    clearUnits?.();
    placements = [];
    root.style.removeProperty("--anchor-height");
    clearTimeout(timer);
    mutations?.disconnect();
    resize?.disconnect();
    cancelAnimationFrame(frame);
    mutations = resize = frame = lastHeight = null;
    screen = null;
    if (!service) return;
    service.removeEventListener("slotRenderEnded", rendered);
    const slots = [anchor, inline].filter(Boolean);
    if (slots.length) window.googletag.destroySlots(slots);
    box?.remove();
    service = anchor = inline = box = slotBox = null;
  }

  window.quizAds = { start, advance, clear };
  if (!document.documentElement.classList.contains("resuming")) start();
})();
