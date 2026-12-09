"use client";

import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import intelligenceStyles from "@/components/quiz/IntelligenceExperience.module.css";
import type { RewardedArticlePopup } from "@/lib/galleries";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import styles from "./RewardedGalleryArticle.module.css";

const followUpFlows = {
  photo: {
    questions: [
      { title: "What Photos Do You Want To See?", choices: ["Deleted Photos", "Old Photos"] },
      { title: "How Long Back?", choices: ["Recent", "Years Ago"] },
    ],
    readyTitle: "Your Content Is Ready",
    cta: "See Options",
  },
} as const;
type FollowUpStep = 0 | 1 | "ready";

export function RewardedArticleContinue({ articleId, children, challenge: Challenge, followUp, image, landingStyle, loadingLabel, popup, title, unavailableLabel = "No ad is available right now. Please try again." }: {
  articleId: string;
  children: ReactNode;
  challenge?: (props: { headingId: string; loadingLabel: string }) => ReactNode;
  followUp?: keyof typeof followUpFlows;
  image: ReactNode;
  landingStyle?: "intelligence";
  loadingLabel: string;
  popup?: RewardedArticlePopup;
  title: string;
  unavailableLabel?: string;
}) {
  const [completed, setCompleted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [popupMode, setPopupMode] = useState<boolean | null>(null);
  const [challengeStarted, setChallengeStarted] = useState(false);
  const [followUpStep, setFollowUpStep] = useState<FollowUpStep | null>(null);
  const followUpHeading = useRef<HTMLHeadingElement>(null);
  const challengeStartTracked = useRef(false);
  const trackLandingAd = useCallback(() => {
    if (Challenge && challengeStartTracked.current) return;
    challengeStartTracked.current = true;
    trackRewardedQuizStart();
  }, [Challenge]);
  const flow = followUp ? followUpFlows[followUp] : undefined;
  const inFollowUp = followUpStep !== null;
  const question = followUpStep === 0 || followUpStep === 1 ? flow?.questions[followUpStep] : undefined;
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted: inFollowUp ? undefined : trackLandingAd });
  const popupActive = popupMode === true && !completed;
  const showEntry = popup && popupMode !== false && !completed;
  const quizLanding = landingStyle === "intelligence";
  const popupTitleId = `${articleId}-popup-title`;
  const popupIntroId = `${articleId}-popup-intro`;
  const popupNoteId = `${articleId}-popup-note`;
  const adNote = challengeStarted ? undefined : followUpStep === "ready" ? "One short ad left to open the guide." : !inFollowUp ? popup?.adNote : undefined;

  useLayoutEffect(() => {
    setPopupMode(Boolean(popup) && hasNursePopup(window.location.search, window.location.pathname));
  }, [popup]);

  useLayoutEffect(() => {
    if (completed) window.scrollTo({ top: 0, behavior: "instant" });
  }, [completed]);

  useLayoutEffect(() => {
    if (followUpStep !== null) followUpHeading.current?.focus();
  }, [followUpStep]);

  function continueReading() {
    if (busy || !popupActive || question) return;
    setUnavailable(false);
    void runGate(() => {
      if (Challenge) setChallengeStarted(true);
      else if (flow && !inFollowUp) setFollowUpStep(0);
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
    <article className={styles.gallery} data-rewarded-gallery data-opaque-popup={Boolean(Challenge) || undefined} data-quiz-landing={quizLanding || undefined}
      data-popup-resolved={popupMode !== null || undefined} data-popup-active={popupActive || undefined}>
      <header className={styles.hero} data-gallery-hero inert={popupActive}>
        <h1 className={styles.title}>{title}</h1>
        {image}
      </header>
      {showEntry && (quizLanding ? (
        <section className={styles.quizLander} data-popup-ready={popupMode === true || undefined} aria-labelledby={popupTitleId}>
          <div className={`${intelligenceStyles.frame} ${intelligenceStyles.fullViewport}`}
            data-campaign={popupActive || undefined} data-popup-resolved={popupMode !== null || undefined} data-google-interstitial="false">
            <div className={intelligenceStyles.landing} data-article-popup-card onClick={handlePopupCardClick}>
              <img className={styles.mobilityIcon} src="/images/mobility-scooter-landing-icon.webp"
                alt="" width={72} height={72} loading="lazy" decoding="async" />
              <h1 id={popupTitleId}>{popup.title}</h1>
              <p className={intelligenceStyles.intro}>{popup.intro}</p>
              <button className={intelligenceStyles.primary} disabled={busy}
                aria-describedby={adNote ? popupNoteId : undefined} onClick={continueReading} type="button">
                {busy ? loadingLabel : <>{popup.cta}<span aria-hidden="true" className={intelligenceStyles.arrow}>→</span></>}
              </button>
            </div>
            {(adNote || unavailable) && <div className={intelligenceStyles.screenMessages}>
              {unavailable && <p className={intelligenceStyles.notice} role="status">{unavailableLabel}</p>}
              {adNote && <p className={intelligenceStyles.adNote} id={popupNoteId}>{adNote}</p>}
            </div>}
          </div>
        </section>
      ) : (
        <div
          className={styles.overlay}
          data-nurse-popup-dialog
          data-popup-ready={popupMode === true || undefined}
          role="dialog"
          aria-modal="true"
          aria-labelledby={popupTitleId}
          aria-describedby={adNote ? (inFollowUp ? popupNoteId : `${popupIntroId} ${popupNoteId}`) : undefined}
        >
          {challengeStarted && Challenge ? (
            Challenge({ headingId: popupTitleId, loadingLabel })
          ) : <div aria-busy={busy} className={styles.popup} data-article-popup-card data-article-follow-up={followUpStep ?? undefined}
            data-google-interstitial="false" onClick={inFollowUp ? undefined : handlePopupCardClick}>
            {inFollowUp ? (
              <h2 id={popupTitleId} ref={followUpHeading} tabIndex={-1}>{question?.title ?? flow?.readyTitle}</h2>
            ) : (
              <>
                <h2 id={popupTitleId}>{popup.title}</h2>
                <p id={popupIntroId}>{popup.intro}</p>
              </>
            )}
            {question ? (
              <div className={styles.followUpChoices}>
                {question.choices.map(choice => (
                  <button type="button" key={choice} onClick={() => setFollowUpStep(followUpStep === 0 ? 1 : "ready")}>{choice}</button>
                ))}
              </div>
            ) : (
              <button aria-describedby={adNote ? popupNoteId : undefined} className={styles.continue} data-google-interstitial="false"
                disabled={busy} onClick={continueReading} type="button">
                {busy ? loadingLabel : (
                  <span className={styles.popupActionLabel}>
                    {followUpStep === "ready" ? flow?.cta : popup.cta}
                    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14m-7-7 7 7-7 7" />
                    </svg>
                  </span>
                )}
              </button>
            )}
            {unavailable && <p role="status">{unavailableLabel}</p>}
          </div>}
          {adNote && <p className={styles.popupNote} id={popupNoteId}>{adNote}</p>}
        </div>
      ))}
      <div className={styles.body} id={articleId} inert={popupActive} data-gallery-body>
        {children}
      </div>
    </article>
  );
}
