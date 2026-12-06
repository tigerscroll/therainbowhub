"use client";

import { useRef, useState, type ReactNode } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import { trackRewardedQuizStart } from "@/lib/tracking";
import styles from "./RewardedGalleryArticle.module.css";

export function RewardedArticleContinue({ articleClassName, articleId, adNote, adNoteId, children, image, label, loadingLabel, title }: {
  articleClassName: string;
  articleId: string;
  adNote: string;
  adNoteId: string;
  children: ReactNode;
  image: ReactNode;
  label: string;
  loadingLabel: string;
  title: string;
}) {
  const [completed, setCompleted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const articleRef = useRef<HTMLDivElement>(null);
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted: trackRewardedQuizStart });

  const readArticle = () => articleRef.current?.scrollIntoView({ behavior: "instant" });

  function continueReading() {
    if (busy) return;
    if (completed) {
      readArticle();
      return;
    }
    setUnavailable(false);
    void runGate(() => {
      setCompleted(true);
      window.requestAnimationFrame(readArticle);
    }, {
      retryOnClose: false,
      scrollAfter: false,
      onUnavailable: () => setUnavailable(true),
    });
  }

  return (
    <article className={styles.gallery} data-rewarded-gallery data-landing-locked={!completed || undefined}>
      <header className={styles.hero} data-gallery-hero>
        <h1 className={styles.title}>{title}</h1>
        <div className={styles.heroPhoto}>
          {image}
          <div className={styles.gate} data-reward-complete={completed || undefined}>
            <button aria-describedby={completed ? undefined : adNoteId} className={styles.continue} data-google-interstitial="false" disabled={busy} onClick={continueReading} type="button">
              {busy ? loadingLabel : label}
              {!busy && (
                <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14m-7-7 7 7 7-7" />
                </svg>
              )}
            </button>
            {unavailable && <span className={styles.status} role="status">No ad is available right now. Please try again.</span>}
          </div>
        </div>
        <p className={styles.adNote} id={adNoteId}>{adNote}</p>
      </header>
      <div className={`${styles.body} ${articleClassName}`} id={articleId} ref={articleRef} hidden={!completed} data-gallery-body>
        {children}
      </div>
    </article>
  );
}
