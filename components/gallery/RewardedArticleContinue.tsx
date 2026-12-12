"use client";

import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import type { RewardedArticlePopup } from "@/lib/galleries";
import { nurseEntryProgressKey, nurseEntryScope, readNurseEntryProgress } from "@/lib/nurseEntry";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import { ArticleLandingGuide } from "./ArticleLandingGuide";
import { ArticleRewardLanding } from "./ArticleRewardLanding";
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

export function RewardedArticleContinue({ articleId, alwaysShowEntry = false, children, challenge: Challenge, entryRewardTotal = 1, followUp, image, landingStyle, loadingLabel, popup, title, unavailableLabel = "No ad is available right now. Please try again." }: {
  articleId: string;
  alwaysShowEntry?: boolean;
  children: ReactNode;
  challenge?: (props: { headingId: string; loadingLabel: string }) => ReactNode;
  entryRewardTotal?: 1 | 3;
  followUp?: keyof typeof followUpFlows;
  image: ReactNode;
  landingStyle?: "intelligence" | "nurse" | "beaches";
  loadingLabel: string;
  popup?: RewardedArticlePopup;
  title: string;
  unavailableLabel?: string;
}) {
  const [completed, setCompleted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [popupMode, setPopupMode] = useState<boolean | null>(alwaysShowEntry && popup ? true : null);
  const [interactive, setInteractive] = useState(false);
  const [challengeStarted, setChallengeStarted] = useState(false);
  const [entryRewards, setEntryRewards] = useState(0);
  const [followUpStep, setFollowUpStep] = useState<FollowUpStep | null>(null);
  const entryHeading = useRef<HTMLHeadingElement>(null);
  const followUpHeading = useRef<HTMLHeadingElement>(null);
  const challengeStartTracked = useRef(false);
  const trackLandingAd = useCallback(() => {
    if ((Challenge || entryRewardTotal > 1) && challengeStartTracked.current) return;
    challengeStartTracked.current = true;
    trackRewardedQuizStart();
  }, [Challenge, entryRewardTotal]);
  const flow = followUp ? followUpFlows[followUp] : undefined;
  const inFollowUp = followUpStep !== null;
  const question = followUpStep === 0 || followUpStep === 1 ? flow?.questions[followUpStep] : undefined;
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted: inFollowUp ? undefined : trackLandingAd });
  const popupActive = popupMode === true && !completed;
  const showEntry = popup && popupMode !== false && !completed;
  const quizLanding = landingStyle !== undefined;
  const mobilityLanding = landingStyle === "intelligence";
  const beachLanding = landingStyle === "beaches";
  const popupTitleId = `${articleId}-popup-title`;
  const popupIntroId = `${articleId}-popup-intro`;
  const popupNoteId = `${articleId}-popup-note`;
  const additionalEntryReward = entryRewardTotal > 1 && entryRewards > 0 && !completed;
  const remainingEntryRewards = entryRewardTotal - entryRewards;
  const entrySubject = alwaysShowEntry ? "article" : "guide";
  const adNote = challengeStarted ? undefined
    : entryRewardTotal > 1 ? (remainingEntryRewards === 1 ? `One short ad left to open the ${entrySubject}.` : `${remainingEntryRewards} short ads to open the ${entrySubject}.`)
      : followUpStep === "ready" ? "One short ad left to open the guide." : !inFollowUp ? popup?.adNote : undefined;
  const entryTitle = remainingEntryRewards === 1
    ? (alwaysShowEntry ? "1 more ad required to start" : "One More Ad To Go")
    : (alwaysShowEntry ? "2 more ads required to start" : "Two More Ads To Go");

  useLayoutEffect(() => {
    setPopupMode(Boolean(popup) && (alwaysShowEntry || hasNursePopup(window.location.search, window.location.pathname)));
    if (alwaysShowEntry) {
      try {
        setEntryRewards(readNurseEntryProgress(window.sessionStorage.getItem(nurseEntryProgressKey), nurseEntryScope(window.location.search)));
      } catch {
        // Opening progress still works in memory when storage is unavailable.
      }
    }
    setInteractive(true);
  }, [alwaysShowEntry, popup]);

  useLayoutEffect(() => {
    if (completed) window.scrollTo({ top: 0, behavior: "instant" });
  }, [completed]);

  useLayoutEffect(() => {
    if (followUpStep !== null) followUpHeading.current?.focus();
  }, [followUpStep]);

  useLayoutEffect(() => {
    if (additionalEntryReward) entryHeading.current?.focus({preventScroll: true});
  }, [additionalEntryReward, entryRewards]);

  function continueReading() {
    if (busy || !interactive || !popupActive || question) return;
    setUnavailable(false);
    void runGate(() => {
      if (Challenge) setChallengeStarted(true);
      else if (flow && !inFollowUp) setFollowUpStep(0);
      else {
        const next = entryRewards + 1;
        if (alwaysShowEntry) {
          try {
            if (next < entryRewardTotal) window.sessionStorage.setItem(nurseEntryProgressKey, `${next}:${nurseEntryScope(window.location.search)}`);
            else window.sessionStorage.removeItem(nurseEntryProgressKey);
          } catch {
            // Storage is only for reloads, not for counting rewards on this page.
          }
        }
        if (next < entryRewardTotal) setEntryRewards(next);
        else setCompleted(true);
      }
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
          <ArticleRewardLanding headingId={popupTitleId} icon={mobilityLanding ? "/images/mobility-scooter-landing-icon.webp" : undefined}
            headingRef={additionalEntryReward ? entryHeading : undefined}
            wrapTitle={landingStyle === "nurse"}
            title={additionalEntryReward ? entryTitle : popup.title}
            intro={popup.intro} cta={additionalEntryReward ? (remainingEntryRewards === 1 ? "Watch Final Ad" : "Watch Ad") : popup.cta}
            entryProgress={additionalEntryReward ? {completed: entryRewards, total: entryRewardTotal, label: `Ads completed: ${entryRewards} of ${entryRewardTotal}`} : undefined}
            disclosure={adNote} disclosureId={popupNoteId}
            loadingLabel={loadingLabel} busy={busy} notice={unavailable ? unavailableLabel : undefined}
            campaign={popupActive} resolved={interactive} onStart={continueReading} />
          {alwaysShowEntry && <ArticleLandingGuide topic="nurse" />}
          {mobilityLanding && <ArticleLandingGuide topic="mobility-scooter" />}
          {beachLanding && <ArticleLandingGuide topic="beaches" />}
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
