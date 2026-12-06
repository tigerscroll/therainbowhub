"use client";

import { useLayoutEffect, useState, type MouseEvent, type ReactNode } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import type { RewardedArticlePopup } from "@/lib/galleries";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import styles from "./RewardedGalleryArticle.module.css";

export function RewardedArticleContinue({ articleId, children, image, loadingLabel, popup, title }: {
  articleId: string;
  children: ReactNode;
  image: ReactNode;
  loadingLabel: string;
  popup?: RewardedArticlePopup;
  title: string;
}) {
  const [completed, setCompleted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [popupMode, setPopupMode] = useState<boolean | null>(null);
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted: trackRewardedQuizStart });
  const popupActive = popupMode === true && !completed;
  const popupTitleId = `${articleId}-popup-title`;
  const popupIntroId = `${articleId}-popup-intro`;
  const popupNoteId = `${articleId}-popup-note`;

  useLayoutEffect(() => {
    setPopupMode(Boolean(popup) && hasNursePopup(window.location.search, window.location.pathname));
  }, [popup]);

  useLayoutEffect(() => {
    if (completed) window.scrollTo({ top: 0, behavior: "instant" });
  }, [completed]);

  function continueReading() {
    if (busy || !popupActive) return;
    setUnavailable(false);
    void runGate(() => setCompleted(true), {
      retryOnClose: false,
      scrollAfter: false,
      onUnavailable: () => setUnavailable(true),
    });
  }

  function handlePopupCardClick(event: MouseEvent<HTMLDivElement>) {
    // The button already handles its own click (including keyboard activation).
    if (event.target instanceof Element && event.target.closest("button")) return;
    if (window.getSelection()?.isCollapsed === false) return;
    continueReading();
  }

  return (
    <article className={styles.gallery} data-rewarded-gallery data-popup-resolved={popupMode !== null || undefined} data-popup-active={popupActive || undefined}>
      <header className={styles.hero} data-gallery-hero inert={popupActive}>
        <h1 className={styles.title}>{title}</h1>
        {image}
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
          <div aria-busy={busy} className={styles.popup} data-article-popup-card data-google-interstitial="false" onClick={handlePopupCardClick}>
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
      <div className={styles.body} id={articleId} inert={popupActive} data-gallery-body>
        {children}
      </div>
    </article>
  );
}
