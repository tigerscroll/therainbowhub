import type { GoogleTag, GptEvent, GptSlot, PubAds } from "./gpt";

export const INTERSTITIAL_REARM_MS = 60_000;
const SPA_NAVIGATION_EVENT = "rainbowhub:spa-navigation";
const BLOCKED_RECHECK_MS = 1_000;

const OVERLAY_SELECTOR = [
  "dialog[open]",
  "[aria-modal='true']",
  "[data-overlay-open='true']",
  "[data-ad-overlay='true']",
  "[role='dialog'][data-state='open']",
  "[id^='google_ads_iframe_'][id$='__container__']",
].join(",");

function isVisibleOverlay(element: Element) {
  if (!(element instanceof HTMLElement)) return false;
  const style = window.getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return false;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 1 || rect.height <= 1) return false;
  if (element.matches("[id^='google_ads_iframe_'][id$='__container__']")) {
    return style.position === "fixed" || rect.width >= window.innerWidth * .75 || rect.height >= window.innerHeight * .75;
  }
  return true;
}

function hasVisibleOverlay() {
  return Array.from(document.querySelectorAll(OVERLAY_SELECTOR)).some(isVisibleOverlay);
}

/**
 * Keeps one GPT-managed interstitial opportunity prepared throughout a quiz
 * SPA. After a viewable impression, replace the slot when its overlay is gone.
 * Replacing the slot only prepares inventory for a later eligible navigation;
 * Google decides whether to serve and applies its own frequency cap.
 */
export function mountQuizInterstitial(adUnitPath: string, { rearmDelayMs = INTERSTITIAL_REARM_MS }: { rearmDelayMs?: number } = {}) {
  const rearmImmediately = rearmDelayMs === 0;
  let disposed = false;
  let googletag: GoogleTag | undefined;
  let pubads: PubAds | undefined;
  let slot: GptSlot | null = null;
  let impressionListener: ((event: GptEvent) => void) | null = null;
  let viewableAt: number | null = null;
  let rearmTimer: number | null = null;
  let overlayObserver: MutationObserver | null = null;
  let rearming = false;

  const clearRearmTimer = () => {
    if (rearmTimer === null) return;
    window.clearTimeout(rearmTimer);
    rearmTimer = null;
  };

  const removeImpressionListener = () => {
    if (!impressionListener) return;
    try { pubads?.removeEventListener?.("impressionViewable", impressionListener); } catch { /* Best-effort GPT cleanup. */ }
    impressionListener = null;
  };

  const destroyCurrentSlot = () => {
    removeImpressionListener();
    if (!slot) return;
    try { googletag?.destroySlots?.([slot]); } catch { /* Navigation must remain usable. */ }
    slot = null;
  };

  const defineAndDisplaySlot = () => {
    if (disposed || !googletag) return;
    const format = googletag.enums?.OutOfPageFormat?.INTERSTITIAL;
    if (format === undefined || !googletag.defineOutOfPageSlot || !googletag.pubads || !googletag.display) return;

    const nextSlot = googletag.defineOutOfPageSlot(adUnitPath, format);
    if (!nextSlot) return;

    slot = nextSlot;
    pubads = googletag.pubads();
    nextSlot.setConfig?.({
      interstitial: {
        triggers: {
          navBar: false,
          unhideWindow: false,
          inactivity: false,
          endOfArticle: false,
          continueReading: false,
          backward: false,
        },
      },
    });
    nextSlot.addService(pubads);

    impressionListener = (event) => {
      if (disposed || event.slot !== nextSlot || slot !== nextSlot || viewableAt !== null) return;
      viewableAt = Date.now();
      if (rearmImmediately) queueMicrotask(checkRearmEligibility);
      else scheduleRearm(rearmDelayMs);
    };
    pubads.addEventListener("impressionViewable", impressionListener);

    if (!googletag.pubadsReady) googletag.enableServices?.();
    googletag.display(nextSlot);
  };

  const isRearmBlocked = () => (!rearmImmediately && document.visibilityState !== "visible") || hasVisibleOverlay();

  const stopWatchingOverlay = () => {
    if (!overlayObserver) return;
    overlayObserver.disconnect();
    overlayObserver = null;
    document.removeEventListener("transitionend", checkRearmEligibility, true);
    document.removeEventListener("animationend", checkRearmEligibility, true);
  };

  const waitForOverlay = () => {
    if (!rearmImmediately) {
      scheduleRearm(BLOCKED_RECHECK_MS);
      return;
    }
    if (overlayObserver) return;
    // Web interstitials don't expose a public closed event. Observe dismissal
    // only while the viewed slot is pending, without polling or a cooldown.
    overlayObserver = new MutationObserver(checkRearmEligibility);
    overlayObserver.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "open", "aria-modal", "data-overlay-open", "data-ad-overlay", "data-state"],
    });
    document.addEventListener("transitionend", checkRearmEligibility, true);
    document.addEventListener("animationend", checkRearmEligibility, true);
  };

  const checkRearmEligibility = () => {
    clearRearmTimer();
    if (disposed || rearming || viewableAt === null || !slot) return;

    const remaining = rearmImmediately ? 0 : rearmDelayMs - (Date.now() - viewableAt);
    if (remaining > 0) {
      scheduleRearm(remaining);
      return;
    }
    if (isRearmBlocked()) {
      waitForOverlay();
      return;
    }

    stopWatchingOverlay();
    rearming = true;
    window.googletag?.cmd.push(() => {
      try {
        if (disposed) return;
        if (isRearmBlocked()) {
          waitForOverlay();
          return;
        }
        // Don't create a second slot if GPT can't retire the one it owns.
        if (!slot || !googletag?.destroySlots || googletag.destroySlots([slot]) === false) return;
        removeImpressionListener();
        slot = null;
        viewableAt = null;
        defineAndDisplaySlot();
      } catch {
        // A failed replacement should not block the quiz or start a retry loop.
      } finally {
        rearming = false;
      }
    });
  };

  function scheduleRearm(delay: number) {
    if (disposed || rearmTimer !== null) return;
    rearmTimer = window.setTimeout(checkRearmEligibility, Math.max(0, delay));
  }

  const recheck = () => checkRearmEligibility();
  window.addEventListener(SPA_NAVIGATION_EVENT, recheck);
  window.addEventListener("popstate", recheck);
  window.addEventListener("hashchange", recheck);
  document.addEventListener("visibilitychange", recheck);

  queueMicrotask(() => {
    if (disposed) return;
    window.googletag ??= { cmd: [] };
    window.googletag.cmd.push(() => {
      if (disposed) return;
      googletag = window.googletag;
      try { defineAndDisplaySlot(); } catch { destroyCurrentSlot(); }
    });
  });

  return () => {
    if (disposed) return;
    disposed = true;
    clearRearmTimer();
    stopWatchingOverlay();
    window.removeEventListener(SPA_NAVIGATION_EVENT, recheck);
    window.removeEventListener("popstate", recheck);
    window.removeEventListener("hashchange", recheck);
    document.removeEventListener("visibilitychange", recheck);
    destroyCurrentSlot();
  };
}
