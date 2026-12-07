"use client";

import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { mountQuizInterstitial } from "@/components/quiz/interstitialAds";
import { siteConfig } from "@/lib/siteConfig";
import { trackInterstitialQuizStart } from "@/lib/tracking";

export function SlideNavigation({ children, className, eligible, galleryPath, slide, slideCount }: {
  children: ReactNode;
  className: string;
  eligible: boolean;
  galleryPath: string;
  slide: number;
  slideCount: number;
}) {
  const [campaignQuery, setCampaignQuery] = useState("");
  const destination = eligible ? `${galleryPath}/slide/${slide + 1}` : galleryPath;

  useLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.delete("story");
    const query = params.toString();
    setCampaignQuery(query ? `?${query}` : "");
  }, []);

  useEffect(() => {
    // Preserve bookmarks from the old query-string gallery.
    const current = new URL(window.location.href);
    const legacyStory = current.searchParams.get("story") ?? "";
    const legacySlide = /^\d+$/.test(legacyStory) ? Number(legacyStory) : 0;
    if (slide === 1 && legacySlide > 1 && legacySlide <= slideCount) {
      current.pathname = `${galleryPath}/slide/${legacySlide}`;
      current.searchParams.delete("story");
      window.location.replace(current);
      return;
    }
    if (eligible) return mountQuizInterstitial(siteConfig.displayAdUnitPath, {
      rearm: "none",
      onViewable: trackInterstitialQuizStart,
    });
  }, [eligible, galleryPath, slide, slideCount]);

  return (
    <a className={className} data-google-interstitial={eligible ? "true" : "false"} href={destination + campaignQuery}>
      {children}
    </a>
  );
}
