import type { GoogleTag, GptEvent, GptSlot, PubAds } from "../quiz/gpt";
import { queueGptAd } from "../quiz/gptStartup.mjs";
import { siteConfig } from "@/lib/siteConfig";
import { trackRewardedAdStarted, trackRewardedQuizStart } from "@/lib/tracking";

export type NurseRewardResult = "earned" | "closed" | "unavailable" | "occupied";
type OwnedSlot = { tag: GoogleTag; service: PubAds; slot: GptSlot };
type SlotLease = { active: boolean; retiring?: OwnedSlot };
const leaseKey = Symbol.for("rainbow-hub:nurse-rewarded-slot");

function visibleFullPageAd() {
  const selectors = 'iframe[id^="google_ads_iframe_"], iframe[name^="google_ads_iframe_"], [id^="google_ads_iframe_"][id$="__container__"], body > ins';
  return Array.from(document.querySelectorAll(selectors)).some(element => {
    if (element.tagName === "INS" &&
      (getComputedStyle(element).position !== "fixed" || !element.querySelector("iframe"))) return false;
    const box = element.getBoundingClientRect();
    if (Math.min(box.right, innerWidth) - Math.max(box.left, 0) < innerWidth * .75 ||
      Math.min(box.bottom, innerHeight) - Math.max(box.top, 0) < innerHeight * .75) return false;
    for (let node: Element | null = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === "none" || style.visibility !== "visible" || Number(style.opacity) === 0) return false;
    }
    return true;
  });
}

function retire({ tag, service, slot }: OwnedSlot) {
  try {
    return tag.destroySlots?.([slot]) === true || service.getSlots?.().includes(slot) === false;
  } catch {
    return false;
  }
}

// One lease per document, even if the gallery is remounted or mixed with a newer bundle.
// Keep the lease until after GPT's close callback and slot cleanup have finished.
export function requestNurseReward(signal: AbortSignal): Promise<NurseRewardResult> {
  if (signal.aborted) return Promise.resolve("closed");
  const host = window as Window & { [leaseKey]?: SlotLease };
  const lease = host[leaseKey] ??= { active: false };
  if (lease.active || visibleFullPageAd()) return Promise.resolve("occupied");
  const cleanedUpPreviousSlot = Boolean(lease.retiring);
  if (lease.retiring) {
    if (!retire(lease.retiring)) return Promise.resolve("occupied");
    lease.retiring = undefined;
  }
  lease.active = true;

  return new Promise(resolve => {
    let owned: OwnedSlot | undefined;
    let cancelStartup: (() => void) | undefined;
    let settled = false;
    let showing = false;
    let shown = false;
    let granted = false;
    let closed = false;
    let timer = window.setTimeout(() => finish("unavailable"), 12000);

    function ours(event: GptEvent) { return !settled && owned?.slot === event.slot; }
    function finish(result: NurseRewardResult) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cancelStartup?.();
      signal.removeEventListener("abort", onAbort);
      if (owned) {
        const { service } = owned;
        for (const [name, listener] of handlers) {
          try { service.removeEventListener?.(name, listener); } catch { /* Slot identity still filters late events. */ }
        }
        if (!retire(owned)) lease.retiring = owned;
      }
      window.setTimeout(() => {
        lease.active = false;
        resolve(result);
      }, 0);
    }

    function onAbort() {
      // Navigation can abandon the reward, but must not close an ad currently in view.
      if (!showing) finish("closed");
    }

    function checkForLostClose() {
      if (!visibleFullPageAd()) finish("unavailable");
      else timer = window.setTimeout(checkForLostClose, 30000);
    }

    function onReady(event: GptEvent) {
      if (!ours(event) || showing) return;
      if (signal.aborted) return finish("closed");
      if (visibleFullPageAd()) return finish("occupied");
      showing = true;
      try {
        if (event.makeRewardedVisible?.() !== true) return finish("unavailable");
      } catch {
        return finish("unavailable");
      }
      shown = true;
      trackRewardedAdStarted();
      trackRewardedQuizStart();
      if (closed) return finish(granted ? "earned" : "closed");
      window.clearTimeout(timer);
      timer = window.setTimeout(checkForLostClose, 120000);
    }

    const handlers = [
      ["rewardedSlotReady", onReady],
      ["rewardedSlotGranted", (event: GptEvent) => {
        if (ours(event) && showing && !closed) granted = true;
      }],
      ["rewardedSlotClosed", (event: GptEvent) => {
        if (!ours(event) || !showing || closed) return;
        closed = true;
        if (shown) finish(granted ? "earned" : "closed");
      }],
      ["slotRenderEnded", (event: GptEvent) => {
        if (ours(event) && !showing && event.isEmpty) finish("unavailable");
      }],
    ] as const;

    signal.addEventListener("abort", onAbort, { once: true });
    function requestSlot(tag: GoogleTag) {
      if (settled || signal.aborted) return;
      if (visibleFullPageAd()) return finish("occupied");
      try {
        const format = tag.enums?.OutOfPageFormat?.REWARDED;
        const service = tag.pubads?.();
        if (!format || !service?.removeEventListener || !tag.destroySlots || !tag.display) return finish("unavailable");
        if (service.getSlots?.().some(slot => slot.getAdUnitPath?.() === siteConfig.rewardedAdUnitPath)) return finish("occupied");
        const slot = tag.defineOutOfPageSlot?.(siteConfig.rewardedAdUnitPath, format);
        if (!slot) return finish("unavailable");
        owned = { tag, service, slot };
        for (const [name, listener] of handlers) service.addEventListener(name, listener);
        slot.addService(service);
        const manual = tag.getConfig?.("disableInitialLoad")?.disableInitialLoad ?? service.isInitialLoadDisabled?.();
        tag.display(slot);
        if (manual && !settled && !showing) {
          if (!service.refresh) return finish("unavailable");
          service.refresh([slot]);
        }
      } catch {
        finish("unavailable");
      }
    }

    function start() {
      if (settled || signal.aborted) return;
      const tag: GoogleTag = window.googletag ??= { cmd: [] };
      try {
        cancelStartup = queueGptAd(tag, () => requestSlot(tag), () => finish("unavailable"));
        if (settled) cancelStartup();
      } catch {
        finish("unavailable");
      }
    }
    // If this click finished a previously refused destroy, let GPT unwind before defining another slot.
    if (cleanedUpPreviousSlot) window.setTimeout(start, 0);
    else start();
  });
}
