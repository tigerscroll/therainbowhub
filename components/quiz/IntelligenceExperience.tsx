"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useStrictRewardedCheckpoint } from "@/components/experience/useStrictRewardedCheckpoint";
import { matchIntelligenceCareers, type CareerResultCopy } from "@/lib/intelligenceCareer";
import { intelligenceText, type IntelligenceCopy } from "@/lib/intelligenceCopy";
import { intelligenceEntryCopy, intelligenceGameCopy } from "@/lib/intelligenceGameCopy";
import { CORRECT_PUZZLE_CHOICE_ID, type PuzzleChoiceId } from "@/lib/intelligenceRounds";
import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import { intelligencePageMarker, intelligenceSessionKey, intelligenceStepParam, isIntelligenceEntryStep, readIntelligenceProgress, type IntelligenceProgressState } from "@/lib/intelligenceSession";
import type { IntelligenceQuestion } from "@/lib/intelligenceShortQuiz";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { QuizResultPreparation, useQuizResultPreparation } from "./QuizResultPreparation";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./IntelligenceExperience.module.css";

function initialProgress(): IntelligenceProgressState {
  return { step: "landing", answers: [] };
}

function progressUrlScope(url: URL) {
  const query = new URLSearchParams(url.search);
  query.delete(intelligenceStepParam);
  return `${url.pathname}?${query}`;
}

function writeProgressMarker(url: URL, marker: string | null) {
  if (url.searchParams.get(intelligenceStepParam) === marker) return;
  if (marker === null) url.searchParams.delete(intelligenceStepParam);
  else url.searchParams.set(intelligenceStepParam, marker);
  window.history.replaceState(null, "", url.href);
}

function puzzleText(text: string, locale: IntelligenceLocale) {
  if (locale !== "ar") return text;
  // Keep maths and Latin puzzle codes in their written order inside RTL prose.
  return text.split(/(\b[A-Z]+\d*(?:, [A-Z]+\d*)*\b|\d+(?:[.:]\d+|[²³])*(?:[%°])?(?:\s*[,\/×÷+−–]\s*\d+(?:[.:]\d+|[²³])*(?:[%°])?)*)/gu)
    .map((part, index) => index % 2 ? <bdi dir="ltr" key={index}>{part}</bdi> : part);
}

export function IntelligenceExperience({ copy, questions, loadingLabel, locale, career }: {
  copy: IntelligenceCopy;
  questions: readonly IntelligenceQuestion[];
  loadingLabel: string;
  locale: IntelligenceLocale;
  career: CareerResultCopy;
}) {
  const ui = intelligenceGameCopy[locale];
  const entry = intelligenceEntryCopy[locale];
  const [traffic, setTraffic] = useState<"direct" | "campaign" | "extra" | null>(null);
  const campaign = traffic === null ? null : traffic !== "direct";
  const extraEntry = traffic === "extra";
  const [progress, setProgress] = useState<IntelligenceProgressState>(initialProgress);
  const { step, answers } = progress;
  const [entryFinishing, setEntryFinishing] = useState(false);
  const inEntry = isIntelligenceEntryStep(step) || entryFinishing;
  const lastEntryAd = step === "entry-one";
  const entryCount = entryFinishing ? 3 : lastEntryAd ? 2 : 1;
  const entryProgress = intelligenceText(entry.progress, {count: entryCount, total: 3});
  const [notice, setNotice] = useState("");
  const { stage: calculationStage, ready: reviewReady, reset: resetPreparation } = useQuizResultPreparation(step === "prepare");
  const [record, setRecord] = useState<{score: number; improved: boolean} | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const trackedStart = useRef(false);
  const pendingMarker = useRef<{scope: string; marker: string | null} | null>(null);
  const onAdStarted = useCallback(() => {
    if (step !== "landing" || trackedStart.current) return;
    trackedStart.current = true;
    trackRewardedQuizStart();
  }, [step]);
  const { busy, passRewardGate } = useStrictRewardedCheckpoint({
    onAdStarted,
    onIncomplete: result => setNotice(result === "unavailable" ? copy.adUnavailable : copy.adClosed),
  });
  const { selected: selectedAnswer, select } = useDelayedAnswer();
  const totalQuestions = questions.length;
  const question = Math.min(answers.length, totalQuestions - 1);
  const { presentation, choices: choiceOptions } = questions[question];
  const hits = step === "result" ? answers.map(choice => choice === CORRECT_PUZZLE_CHOICE_ID) : [];
  const total = hits.filter(Boolean).length;
  const careerResult = step === "result" ? matchIntelligenceCareers(hits, career, locale) : null;
  const mistakeCount = hits.length - total;
  let streak = 0;
  let bestStreak = 0;
  for (const hit of hits) {
    streak = hit ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  const showsAdNote = campaign !== false && (step === "landing" || isIntelligenceEntryStep(step) || (step === "prepare" && reviewReady));
  const headingId = "intelligence-heading";
  const noteId = "intelligence-reward-note";
  const adNote = showsAdNote ? <p className={styles.adNote} id={noteId} data-ad-disclosure>{copy.adNote}</p> : null;

  useLayoutEffect(() => {
    const isCampaign = hasNursePopup(window.location.search, window.location.pathname);
    const params = new URLSearchParams(window.location.search);
    const hasExtraEntry = isCampaign && params.has("fbclid");
    setTraffic(hasExtraEntry ? "extra" : isCampaign ? "campaign" : "direct");
    try {
      const marker = params.get(intelligenceStepParam);
      const restored = readIntelligenceProgress(window.sessionStorage.getItem(intelligenceSessionKey(locale)), marker, totalQuestions);
      if (restored && (hasExtraEntry || !isIntelligenceEntryStep(restored.step))) setProgress(restored);
    } catch {
      // Storage can be unavailable; the quiz still runs in memory.
    }
  }, [locale, totalQuestions]);

  const syncPendingMarker = useCallback(() => {
    const pending = pendingMarker.current;
    if (!pending) return;
    const url = new URL(window.location.href);
    if (url.hash === "#goog_rewarded") return;
    pendingMarker.current = null;
    // A real navigation must not inherit progress from the previous quiz URL.
    if (progressUrlScope(url) !== pending.scope) return;
    try {
      writeProgressMarker(url, pending.marker);
    } catch {
      // The active quiz can still continue without history access.
    }
  }, []);

  useLayoutEffect(() => {
    window.addEventListener("popstate", syncPendingMarker);
    window.addEventListener("hashchange", syncPendingMarker);
    return () => {
      window.removeEventListener("popstate", syncPendingMarker);
      window.removeEventListener("hashchange", syncPendingMarker);
    };
  }, [syncPendingMarker]);

  useLayoutEffect(() => {
    if (!busy) syncPendingMarker();
  }, [busy, syncPendingMarker]);

  useLayoutEffect(() => {
    if (step === "landing" || busy) return;
    heading.current?.focus({preventScroll: true});
    const scrollToTop = () => window.scrollTo({top: 0, behavior: "instant"});
    scrollToTop();
    // The browser can restore the old scroll position after a same-document transition.
    const frame = window.requestAnimationFrame(scrollToTop);
    return () => window.cancelAnimationFrame(frame);
  }, [step, question, reviewReady, entryFinishing, busy]);

  useEffect(() => {
    if (!entryFinishing) return;
    const timer = window.setTimeout(() => setEntryFinishing(false), 360);
    return () => window.clearTimeout(timer);
  }, [entryFinishing]);

  useEffect(() => {
    if (step !== "result") return;
    try {
      const key = `intelligence:personal-best:career:v1:${locale}`;
      const value = window.localStorage.getItem(key);
      const previous = value !== null && /^\d{1,3}$/.test(value) && Number(value) <= totalQuestions ? Number(value) : null;
      if (previous === null || total > previous) window.localStorage.setItem(key, String(total));
      setRecord({score: Math.max(previous ?? 0, total), improved: previous !== null && total > previous});
    } catch {
      // The quiz is fully usable with browser storage disabled.
    }
  }, [locale, step, total, totalQuestions]);

  function showStep(next: IntelligenceProgressState) {
    try {
      const destination = new URL(window.location.href);
      const marker = intelligencePageMarker(next);
      if (marker === null) {
        window.sessionStorage.removeItem(intelligenceSessionKey(locale));
      } else {
        window.sessionStorage.setItem(intelligenceSessionKey(locale), JSON.stringify(next));
      }
      // A reward can advance the quiz before GPT removes its temporary entry.
      // Write the marker to the quiz URL, not the entry about to be discarded.
      if (destination.hash === "#goog_rewarded") {
        pendingMarker.current = {scope: progressUrlScope(destination), marker};
      } else {
        pendingMarker.current = null;
        writeProgressMarker(destination, marker);
      }
    } catch {
      // Keep advancing in memory if session storage or history is unavailable.
    }
    setProgress(next);
  }

  function answer(choice: PuzzleChoiceId) {
    if (step !== "question" || entryFinishing || busy) return;
    select(choice, () => {
      const nextAnswers = [...answers, choice];
      showStep({answers: nextAnswers, step: nextAnswers.length === totalQuestions ? "prepare" : "question"});
    });
  }

  function continueCampaign(complete: () => void, unlockOnGrant = false) {
    if (busy || campaign === null) return;
    setNotice("");
    if (!campaign) return complete();
    void passRewardGate(complete, {unlockOnGrant});
  }

  function start() {
    if (step === "landing") continueCampaign(() => showStep({answers: [], step: extraEntry ? "entry-two" : "question"}), !extraEntry);
  }

  function continueEntry() {
    if (!isIntelligenceEntryStep(step) || !extraEntry) return;
    continueCampaign(() => {
      if (step === "entry-two") {
        showStep({answers: [], step: "entry-one"});
      } else {
        // Persist the unlocked quiz immediately, but show the completed bar before swapping screens.
        setEntryFinishing(true);
        showStep({answers: [], step: "question"});
      }
    }, lastEntryAd);
  }

  function startFromLanding(event: MouseEvent<HTMLElement>) {
    if (step !== "landing" || event.defaultPrevented || !(event.target instanceof Element)) return;
    if (event.target.closest("button, a, input, select, textarea, summary, [data-ad-disclosure]")) return;
    const touchScreen = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    if (!touchScreen && !event.target.closest("[data-intelligence-landing]")) return;
    if (window.getSelection()?.isCollapsed !== false) start();
  }

  function seeResults() {
    if (step === "prepare" && reviewReady) continueCampaign(() => showStep({answers, step: "result"}));
  }

  function replay() {
    showStep(initialProgress());
    resetPreparation();
    setRecord(null);
    setNotice("");
    trackedStart.current = false;
    window.requestAnimationFrame(() => {
      window.scrollTo({top: 0, behavior: "instant"});
      startButton.current?.focus({preventScroll: true});
    });
  }

  const rank = total === totalQuestions ? ["🏆", ui.flawless] : total >= totalQuestions * .85 ? ["⚡", ui.sharp]
    : total >= totalQuestions * .65 ? ["🎯", ui.rhythm] : ["🙌", ui.finished];

  return (
    <section className={styles.frame} data-intelligence-experience
      data-campaign={campaign || undefined} data-popup-resolved={campaign !== null || undefined}
      aria-labelledby={headingId} data-google-interstitial="false" onClick={startFromLanding}
      onKeyDown={event => {
        if (step !== "question" || entryFinishing || selectedAnswer !== null || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        if (!/^[123]$/.test(event.key)) return;
        const choice = choiceOptions[Number(event.key) - 1];
        if (choice) {
          event.preventDefault();
          answer(choice.id);
        }
      }}>
      {step === "landing" || inEntry ? (
        <div className={styles.landing} data-intelligence-landing={!inEntry || undefined}
          data-intelligence-entry={inEntry ? 3 - entryCount : undefined}>
          <span className={styles.brain} aria-hidden="true">🧠</span>
          {inEntry ? <>
            <h2 className={styles.entryHeading} id={headingId} ref={heading} tabIndex={-1}>
              {entryFinishing ? entry.ready : lastEntryAd ? entry.one : entry.two}
            </h2>
            <IntelligenceProgress className={styles.entryProgress} label={entryProgress} text={entryProgress}
              question={entryCount} total={3} />
          </> : <>
            <h1 id={headingId}>
              <span className={styles.publicTitle}>{copy.title}</span>
              <span className={styles.popupTitle}>{copy.popupTitle}</span>
            </h1>
            <p className={styles.intro}>{copy.intro}</p>
          </>}
          <button ref={inEntry ? undefined : startButton} type="button" className={styles.primary} disabled={busy || entryFinishing}
            aria-describedby={showsAdNote ? noteId : undefined} onClick={inEntry ? continueEntry : start}>
            {busy || entryFinishing ? loadingLabel : inEntry ? (lastEntryAd ? entry.final : entry.watch) : copy.start}
            {!busy && !entryFinishing && <span aria-hidden="true" className={styles.arrow}>{locale === "ar" ? "←" : "→"}</span>}
          </button>
        </div>
      ) : step === "question" ? (
        <div className={styles.quiz} data-intelligence-question>
          <IntelligenceProgress label={copy.questionProgress} question={question + 1} total={totalQuestions}
            text={intelligenceText(copy.question, {number: question + 1, total: totalQuestions})} />
          <div className={styles.stem}>
            <h2 id={headingId} ref={heading} tabIndex={-1}>{puzzleText(presentation.question, locale)}</h2>
            {presentation.display && <p className={styles.stimulus} dir="ltr">{presentation.display}</p>}
          </div>
          <div className={`${styles.answers} ${styles.neutralAnswers}`} key={question} aria-busy={selectedAnswer !== null}>
            {choiceOptions.map(choice => (
              <PressFeedbackButton className={styles.answer} type="button" key={choice.id}
                selected={selectedAnswer === choice.id} aria-pressed={selectedAnswer === choice.id}
                disabled={busy || selectedAnswer !== null} onClick={() => answer(choice.id)}>{puzzleText(choice.label, locale)}</PressFeedbackButton>
            ))}
          </div>
        </div>
      ) : step === "prepare" ? (
        <div className={styles.checkpoint} data-intelligence-prepare={reviewReady ? "ready" : "calculating"}>
          <QuizResultPreparation stage={calculationStage} phases={[ui.calculationGather, ui.calculationCheck, ui.calculationPrepare]}
            headingId={headingId} headingRef={heading} calculating={ui.calculating} complete={copy.complete}
            nudge={ui.calculationNudge} icon="🧠" readyNote={copy.resultsReady} buttonLabel={copy.finalResults}
            loadingLabel={loadingLabel} busy={busy} adNoteId={showsAdNote ? noteId : undefined}
            arrow={locale === "ar" ? "←" : "→"} onContinue={seeResults} />
        </div>
      ) : (
        <div className={styles.results} data-intelligence-results>
          <div className={styles.scoreHero}>
            <span className={styles.celebration} aria-hidden="true">{rank[0]}</span>
            <p className={styles.kicker}>{intelligenceText(ui.everything, {total: totalQuestions})}</p>
            <h2 id={headingId} ref={heading} tabIndex={-1} aria-label={intelligenceText(copy.score, {score: total, total: totalQuestions})}>
              <bdi dir="ltr">{total} / {totalQuestions}</bdi>
            </h2>
            <p className={styles.reaction} data-intelligence-job-match={careerResult ? true : undefined}>{careerResult?.title ?? rank[1]}</p>
            {careerResult && <>
              <p className={styles.careerDetail}>{careerResult.detail}</p>
              <p className={styles.careerDetail} data-intelligence-skill-breakdown>
                {puzzleText(careerResult.breakdown.map(area => `${area.label}: ${area.score}/${area.total}`).join(" · "), locale)}
              </p>
            </>}
            {record && <p className={styles.record}>{record.improved ? ui.newRecord : intelligenceText(ui.record, {score: record.score, total: totalQuestions})}</p>}
          </div>
          <dl className={styles.stats}>
            <div><dt>{ui.bestStreak}</dt><dd>{bestStreak}</dd></div>
            <div><dt>{ui.correctCount}</dt><dd>{total}</dd></div>
            <div><dt>{ui.incorrectCount}</dt><dd>{mistakeCount}</dd></div>
          </dl>
          <div className={styles.review}>
            <h3 id="intelligence-answer-review">{copy.quickReview}</h3>
            <ol aria-labelledby="intelligence-answer-review">
              {questions.map((item, index) => {
                const chosen = item.choices.find(choice => choice.id === answers[index]);
                const correct = item.choices.find(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID);
                return (
                  <li key={item.prompt} data-correct={hits[index]}>
                    <strong>{puzzleText(item.prompt, locale)}</strong>
                    <p>{copy.yourAnswer} {chosen && puzzleText(chosen.label, locale)}</p>
                    <p><strong>{copy.correctAnswer}</strong> {correct && puzzleText(correct.label, locale)}</p>
                    {item.explanation && <p><strong>{career.why}</strong> {puzzleText(item.explanation, locale)}</p>}
                  </li>
                );
              })}
            </ol>
          </div>
          <button type="button" className={styles.primary} onClick={replay}>{ui.replay}</button>
          <p className={styles.disclaimer}>{copy.quickDisclaimer}</p>
        </div>
      )}
      {(notice || adNote) && <div className={styles.screenMessages}>
        {notice && <p className={styles.notice} role="status">{notice}</p>}
        {adNote}
      </div>}
    </section>
  );
}
