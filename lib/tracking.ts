"use client";

type TrackingPayload = Record<string, string | number | boolean | null | undefined>;

type FacebookPixel = {
  (method: "trackCustom", eventName: string, payload?: TrackingPayload): void;
  (method: "track", eventName: string, payload?: TrackingPayload): void;
};

type GoogleTag = (command: "config" | "event", id: string, payload?: TrackingPayload) => void;

declare global {
  interface Window {
    fbq?: FacebookPixel;
    gtag?: GoogleTag;
  }
}

export function trackPageView(payload: TrackingPayload = {}) {
  if (typeof window === "undefined") {
    return;
  }

  window.fbq?.("track", "PageView", payload);
  window.gtag?.("config", "G-44LV753KWN", payload);
}

function trackMetaQuizStart(trigger: string) {
  if (typeof window === "undefined") return;
  if (typeof window.fbq !== "function") {
    console.warn(`[QuizStart] ${trigger}; Meta Pixel unavailable.`);
    return;
  }
  try {
    window.fbq("trackCustom", "QuizStart");
    console.log(`[QuizStart] ${trigger}; Meta event queued.`);
  } catch {
    console.warn(`[QuizStart] ${trigger}; Meta event could not be queued.`);
  }
}

export function trackInterstitialQuizStart() {
  trackMetaQuizStart("Interstitial viewable");
}

export function trackRewardedQuizStart() {
  trackMetaQuizStart("Rewarded ad started");
}

export function trackRewardedAdStarted() {
  const sendTo = "AW-18146485081/0p8ACLL9tv4cENnG9cxD";
  try {
    if (!window.gtag) {
      console.warn("[RewardedAd] Ad started; Google tag unavailable, conversion not queued.");
      return;
    }
    window.gtag("event", "conversion", { send_to: sendTo });
    console.log("[RewardedAd] Ad started; Google Ads conversion queued.", { send_to: sendTo });
  } catch (error) {
    console.warn("[RewardedAd] Ad started; Google Ads conversion tracking failed.", error);
  }
}
