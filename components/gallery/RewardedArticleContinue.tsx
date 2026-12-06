"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import type { RewardedArticlePopup } from "@/lib/galleries";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import styles from "./RewardedGalleryArticle.module.css";

export function RewardedArticleContinue({ articleClassName, articleId, adNote, adNoteId, children, image, label, loadingLabel, popup, title }: {
  articleClassName: string;
  articleId: string;
  adNote: string;
  adNoteId: string;
  children: ReactNode;
  image: ReactNode;
  label: string;
  loadingLabel: string;
  popup?: RewardedArticlePopup;
  title: string;
}) {
  const [completed, setCompleted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [popupMode, setPopupMode] = useState<boolean | null>(null);
  const articleRef = useRef<HTMLDivElement>(null);
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted: trackRewardedQuizStart });
  const popupActive = popupMode === true && !completed;
  const popupTitleId = `${articleId}-popup-title`;
  const popupIntroId = `${articleId}-popup-intro`;
  const popupNoteId = `${adNoteId}-popup`;

  useLayoutEffect(() => {
    setPopupMode(Boolean(popup) && hasNursePopup(window.location.search));
  }, [popup]);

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
    <article className={styles.gallery} data-rewarded-gallery data-landing-locked={!completed || undefined} data-popup-resolved={popupMode !== null || undefined} data-popup-active={popupActive || undefined}>
      <header className={styles.hero} data-gallery-hero inert={popupActive}>
        <h1 className={styles.title}>{title}</h1>
        <div className={styles.heroPhoto}>
          {image}
          <div className={styles.gate} hidden={popupActive} data-reward-complete={completed || undefined}>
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
        <p className={styles.adNote} hidden={popupActive} id={adNoteId}>{adNote}</p>
      </header>
      {popup && popupMode !== false && !completed && (
        <div
          className={styles.overlay}
          data-nurse-popup-dialog
          data-popup-ready={popupMode === true || undefined}
          role="dialog"
          aria-modal="true"
          aria-labelledby={popupTitleId}
          aria-describedby={`${popupIntroId} ${popupNoteId}`}
        >
          <div className={styles.popup}>
            <h2 id={popupTitleId}>{popup.title}</h2>
            <p id={popupIntroId}>{popup.intro}</p>
            <button aria-describedby={popupNoteId} className={styles.continue} data-google-interstitial="false" disabled={busy} onClick={continueReading} type="button">
              {busy ? loadingLabel : (
                <span className={styles.popupActionLabel}>
                  {popup.cta}
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14m-7-7 7 7-7 7" />
                  </svg>
                </span>
              )}
            </button>
            {unavailable && <p role="status">No ad is available right now. Please try again.</p>}
          </div>
          <p className={styles.popupNote} id={popupNoteId}>{popup.adNote}</p>
        </div>
      )}
      <div className={`${styles.body} ${articleClassName}`} id={articleId} ref={articleRef} inert={!completed} data-article-locked={!completed || undefined} data-gallery-body>
        {children}
      </div>
    </article>
  );
}
