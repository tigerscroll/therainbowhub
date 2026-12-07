"use client";

import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import type { RewardedArticlePopup } from "@/lib/galleries";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import styles from "./RewardedGalleryArticle.module.css";

const followUpQuestions = {
  age: { title: "Age Group", choices: ["Under 18", "18–34", "35–54", "55–64", "65+", "Prefer not to say"], next: "gender" },
  gender: { title: "Gender", choices: ["Woman", "Man", "Non-binary", "Prefer not to say"], next: "ready" },
} as const;
type FollowUpStep = keyof typeof followUpQuestions | "ready";

export function RewardedArticleContinue({ articleId, children, image, loadingLabel, popup, showFollowUp, title }: {
  articleId: string;
  children: ReactNode;
  image: ReactNode;
  loadingLabel: string;
  popup?: RewardedArticlePopup;
  showFollowUp?: boolean;
  title: string;
}) {
  const [completed, setCompleted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [popupMode, setPopupMode] = useState<boolean | null>(null);
  const [followUpStep, setFollowUpStep] = useState<FollowUpStep | null>(null);
  const followUpHeading = useRef<HTMLHeadingElement>(null);
  const question = followUpStep && followUpStep !== "ready" ? followUpQuestions[followUpStep] : null;
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted: followUpStep ? undefined : trackRewardedQuizStart });
  const popupActive = popupMode === true && !completed;
  const popupTitleId = `${articleId}-popup-title`;
  const popupIntroId = `${articleId}-popup-intro`;
  const popupNoteId = `${articleId}-popup-note`;
  const adNote = followUpStep === "ready" ? "One short ad left to open the guide." : !followUpStep ? popup?.adNote : undefined;

  useLayoutEffect(() => {
    setPopupMode(Boolean(popup) && hasNursePopup(window.location.search, window.location.pathname));
  }, [popup]);

  useLayoutEffect(() => {
    if (completed) window.scrollTo({ top: 0, behavior: "instant" });
  }, [completed]);

  useLayoutEffect(() => {
    if (followUpStep) followUpHeading.current?.focus();
  }, [followUpStep]);

  function continueReading() {
    if (busy || !popupActive || question) return;
    setUnavailable(false);
    void runGate(() => {
      if (showFollowUp && !followUpStep) setFollowUpStep("age");
      else setCompleted(true);
    }, {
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
          aria-describedby={adNote ? (followUpStep ? popupNoteId : `${popupIntroId} ${popupNoteId}`) : undefined}
        >
          <div aria-busy={busy} className={styles.popup} data-article-popup-card data-article-follow-up={followUpStep ?? undefined}
            data-google-interstitial="false" onClick={followUpStep ? undefined : handlePopupCardClick}>
            {followUpStep ? (
              <h2 id={popupTitleId} ref={followUpHeading} tabIndex={-1}>{question?.title ?? "Your Guide Is Ready"}</h2>
            ) : (
              <>
                <h2 id={popupTitleId}>{popup.title}</h2>
                <p id={popupIntroId}>{popup.intro}</p>
              </>
            )}
            {question ? (
              <div className={styles.followUpChoices}>
                {question.choices.map(choice => (
                  <button type="button" key={choice} onClick={() => setFollowUpStep(question.next)}>{choice}</button>
                ))}
              </div>
            ) : (
              <button aria-describedby={adNote ? popupNoteId : undefined} className={styles.continue} data-google-interstitial="false"
                disabled={busy} onClick={continueReading} type="button">
                {busy ? loadingLabel : (
                  <span className={styles.popupActionLabel}>
                    {followUpStep === "ready" ? "See Signs" : popup.cta}
                    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14m-7-7 7 7-7 7" />
                    </svg>
                  </span>
                )}
              </button>
            )}
            {unavailable && <p role="status">No ad is available right now. Please try again.</p>}
          </div>
          {adNote && <p className={styles.popupNote} id={popupNoteId}>{adNote}</p>}
        </div>
      )}
      <div className={styles.body} id={articleId} inert={popupActive} data-gallery-body>
        {children}
      </div>
    </article>
  );
}
