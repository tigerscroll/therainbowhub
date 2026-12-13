"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import styles from "./RewardedGalleryArticle.module.css";

export function RewardedArticleBonus({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true });

  useLayoutEffect(() => {
    if (unlocked) content.current?.focus({ preventScroll: true });
  }, [unlocked]);

  function seeContent() {
    setUnavailable(false);
    void runGate(() => setUnlocked(true), {
      onUnavailable: () => setUnavailable(true),
      retryOnClose: false,
      scrollAfter: false,
    });
  }

  return (
    <div className={styles.articleBonus} data-article-bonus data-unlocked={unlocked || undefined}>
      <div aria-hidden={!unlocked || undefined} className={styles.bonusContent} data-bonus-content
        inert={!unlocked} ref={content} tabIndex={-1}>
        {children}
      </div>
      {!unlocked && (
        <button aria-busy={busy || undefined} className={styles.bonusButton} data-google-interstitial="false"
          disabled={busy} onClick={seeContent} type="button">
          <strong>{busy ? "Loading…" : "See Content"}</strong>
          <small>Watch a short ad to unlock the bonus checklist.</small>
          {unavailable && <small role="status">Ad unavailable. Try again.</small>}
        </button>
      )}
    </div>
  );
}
