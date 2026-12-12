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

export function RewardedArticleContinue({ articleId, alwaysShowEntry = false, children, challenge: Challenge, entryRewardTotal = 1, image, landingStyle, loadingLabel, popup, title, unavailableLabel = "No ad is available right now. Please try again." }: {
  articleId: string;
  alwaysShowEntry?: boolean;
  children: ReactNode;
  challenge?: (props: { headingId: string; loadingLabel: string }) => ReactNode;
  entryRewardTotal?: 1 | 3;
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
  const entryHeading = useRef<HTMLHeadingElement>(null);
  const challengeStartTracked = useRef(false);
  const trackLandingAd = useCallback(() => {
    if ((Challenge || entryRewardTotal > 1) && challengeStartTracked.current) return;
    challengeStartTracked.current = true;
    trackRewardedQuizStart();
  }, [Challenge, entryRewardTotal]);
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted: trackLandingAd });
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
      : popup?.adNote;
  const entryTitle = remainingEntryRewards === 1
    ? (landingStyle === "nurse" ? "1 more ad required to start" : "One More Ad To Go")
    : (landingStyle === "nurse" ? "2 more ads required to start" : "Two More Ads To Go");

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
    if (additionalEntryReward) entryHeading.current?.focus({preventScroll: true});
  }, [additionalEntryReward, entryRewards]);

  function continueReading() {
    if (busy || !interactive || !popupActive) return;
    setUnavailable(false);
    void runGate(() => {
      if (Challenge) setChallengeStarted(true);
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
          aria-describedby={adNote ? `${popupIntroId} ${popupNoteId}` : undefined}
        >
          {challengeStarted && Challenge ? (
            Challenge({ headingId: popupTitleId, loadingLabel })
          ) : <div aria-busy={busy} className={styles.popup} data-article-popup-card
            data-google-interstitial="false" onClick={handlePopupCardClick}>
            <h2 id={popupTitleId}>{popup.title}</h2>
            <p id={popupIntroId}>{popup.intro}</p>
            <button aria-describedby={adNote ? popupNoteId : undefined} className={styles.continue} data-google-interstitial="false"
              disabled={busy} onClick={continueReading} type="button">
              {busy ? loadingLabel : (
                <span className={styles.popupActionLabel}>
                  {popup.cta}
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14m-7-7 7 7-7 7" />
                  </svg>
                </span>
              )}
            </button>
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
