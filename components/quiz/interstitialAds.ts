import type { GoogleTag, GptEvent, GptSlot, PubAds } from "./gpt";
import { queueGptAd } from "./gptStartup.mjs";

export const INTERSTITIAL_REARM_MS = 60_000;
const SPA_NAVIGATION_EVENT = "rainbowhub:spa-navigation";
const BLOCKED_RECHECK_MS = 1_000;
const QUIZ_LINK_SELECTOR = ":is(.quiz-engine__flow-container, [data-intelligence-question]) a[data-google-interstitial='true']";
const QUIZ_INPUT_EVENTS = ["pointerdown", "keydown", "click"] as const;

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
 * Keeps one GPT slot mounted across SPA navigation. Quiz-input mode replaces
 * a viewed slot only when real input reaches a quiz link again. An impression
 * or an overlay selector on its own is never evidence that an ad has closed.
 */
type InterstitialOptions = { rearm?: "quiz-input" | "legacy" | "none"; onViewable?: () => void; requestWithInitialLoadDisabled?: boolean };

export function mountQuizInterstitial(adUnitPath: string, { rearm = "legacy", onViewable, requestWithInitialLoadDisabled = false }: InterstitialOptions = {}) {
  const usesLegacyRearm = rearm === "legacy";
  let disposed = false;
  let googletag: GoogleTag | undefined;
  let pubads: PubAds | undefined;
  let slot: GptSlot | null = null;
  let impressionListener: ((event: GptEvent) => void) | null = null;
  let viewableAt: number | null = null;
  let rearmTimer: number | null = null;
  let cancelInitialRequest: (() => void) | undefined;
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
      if (usesLegacyRearm) scheduleRearm(INTERSTITIAL_REARM_MS);
      onViewable?.();
    };
    pubads.addEventListener("impressionViewable", impressionListener);

    googletag.display(nextSlot);
    if (requestWithInitialLoadDisabled && (googletag.getConfig?.("disableInitialLoad")?.disableInitialLoad ?? pubads.isInitialLoadDisabled?.())) {
      pubads.refresh?.([nextSlot]);
    }
  };

  const isRearmBlocked = () => document.visibilityState !== "visible" || hasVisibleOverlay();

  const replaceViewedSlot = () => {
    if (disposed || rearming || viewableAt === null || !slot) return;
    rearming = true;
    window.googletag?.cmd.push(() => {
      try {
        if (disposed) return;
        if (isRearmBlocked()) {
          if (usesLegacyRearm) scheduleRearm(BLOCKED_RECHECK_MS);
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

  const checkRearmEligibility = () => {
    clearRearmTimer();
    if (disposed || rearming || viewableAt === null || !slot) return;
    const remaining = INTERSTITIAL_REARM_MS - (Date.now() - viewableAt);
    if (remaining > 0) scheduleRearm(remaining);
    else if (isRearmBlocked()) scheduleRearm(BLOCKED_RECHECK_MS);
    else replaceViewedSlot();
  };

  const onQuizInput = (event: KeyboardEvent | MouseEvent | PointerEvent) => {
    if (viewableAt === null || !event.isTrusted || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event instanceof KeyboardEvent ? (event.key !== "Enter" && event.key !== " ") || event.repeat : event.button !== 0) return;
    if (event.type === "pointerdown" && !(event as PointerEvent).isPrimary) return;
    const link = event.target instanceof Element ? event.target.closest(QUIZ_LINK_SELECTOR) : null;
    if (!link || link.getAttribute("aria-disabled") === "true" || isRearmBlocked()) return;
    if (event instanceof KeyboardEvent && event.key === " " && link.getAttribute("role") !== "button") return;

    // An overlay could leave an underlying answer focused. For Enter or an
    // assistive click, also confirm no foreground element covers the link.
    const rect = link.getBoundingClientRect();
    const keyboardOrAssistive = event instanceof KeyboardEvent || (event.type === "click" && event.detail === 0);
    const x = keyboardOrAssistive ? rect.left + rect.width / 2 : (event as MouseEvent).clientX;
    const y = keyboardOrAssistive ? rect.top + rect.height / 2 : (event as MouseEvent).clientY;
    if (!link.contains(document.elementFromPoint(x, y))) return;
    replaceViewedSlot();
  };

  function scheduleRearm(delay: number) {
    if (disposed || rearmTimer !== null) return;
    rearmTimer = window.setTimeout(checkRearmEligibility, Math.max(0, delay));
  }

  const recheck = () => checkRearmEligibility();
  if (usesLegacyRearm) {
    window.addEventListener(SPA_NAVIGATION_EVENT, recheck);
    window.addEventListener("popstate", recheck);
    window.addEventListener("hashchange", recheck);
    document.addEventListener("visibilitychange", recheck);
  } else if (rearm === "quiz-input") {
    for (const event of QUIZ_INPUT_EVENTS) window.addEventListener(event, onQuizInput, true);
  }

  queueMicrotask(() => {
    if (disposed) return;
    window.googletag ??= { cmd: [] };
    googletag = window.googletag;
    cancelInitialRequest = queueGptAd(googletag, () => {
      if (disposed) return;
      try { defineAndDisplaySlot(); } catch { destroyCurrentSlot(); }
    });
  });

  return () => {
    if (disposed) return;
    disposed = true;
    cancelInitialRequest?.();
    clearRearmTimer();
    if (usesLegacyRearm) {
      window.removeEventListener(SPA_NAVIGATION_EVENT, recheck);
      window.removeEventListener("popstate", recheck);
      window.removeEventListener("hashchange", recheck);
      document.removeEventListener("visibilitychange", recheck);
    } else if (rearm === "quiz-input") {
      for (const event of QUIZ_INPUT_EVENTS) window.removeEventListener(event, onQuizInput, true);
    }
    destroyCurrentSlot();
  };
}
