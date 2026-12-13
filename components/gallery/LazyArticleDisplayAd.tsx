"use client";

import { useEffect, useRef, useState } from "react";
import { createDisplayAd } from "@/components/quiz/displayAds";
import { siteConfig } from "@/lib/siteConfig";
import styles from "./RewardedGalleryArticle.module.css";

// The display unit supports multiple formats; only offer dimensions the slot can fit.
const articleSizes: Array<[number, number]> = [
  [728, 90], [468, 60], [336, 280], [336, 210], [320, 250], [320, 100], [320, 50],
  [300, 600], [300, 250], [300, 100], [300, 75], [300, 50], [300, 31], [292, 30],
  [250, 250], [250, 200], [234, 60], [216, 36], [200, 200], [180, 150], [168, 28],
  [160, 600], [125, 125], [120, 600], [120, 240], [120, 60], [120, 30], [88, 31],
];

export function LazyArticleDisplayAd({ placement }: { placement: string }) {
  const container = useRef<HTMLElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const [requested, setRequested] = useState(false);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    if (!container.current || !window.IntersectionObserver) return;
    let ad: ReturnType<typeof createDisplayAd> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || ad || !slot.current) return;
      observer.disconnect();
      setRequested(true);
      const tag = window.googletag ??= { cmd: [] };
      ad = createDisplayAd(tag, slot.current, siteConfig.displayAdUnitPath, placement, setEmpty, articleSizes, true);
    }, { rootMargin: "350px 0px" });
    observer.observe(container.current);
    return () => { observer.disconnect(); ad?.destroy(); };
  }, [placement]);

  return (
    <aside aria-label="Advertisement" className={styles.articleAd} data-article-display={placement}
      data-requested={requested || undefined} data-empty={empty || undefined} ref={container}>
      <div className={styles.articleAdSlot} id={`article-display-${placement}`} ref={slot} />
    </aside>
  );
}
