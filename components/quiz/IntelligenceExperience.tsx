"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import { intelligenceText, type IntelligenceCopy } from "@/lib/intelligenceCopy";
import { intelligenceGameCopy } from "@/lib/intelligenceGameCopy";
import { CORRECT_PUZZLE_CHOICE_ID, type PuzzleChoiceId } from "@/lib/intelligenceRounds";
import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import { intelligencePageMarker, intelligenceSessionKey, intelligenceStepParam, readIntelligenceProgress, type IntelligenceProgressState } from "@/lib/intelligenceSession";
import type { IntelligenceQuestion } from "@/lib/intelligenceShortQuiz";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./IntelligenceExperience.module.css";

function initialProgress(): IntelligenceProgressState {
  return { step: "landing", answers: [] };
}

const calculationPhaseMs = 1400;

export function IntelligenceExperience({ copy, questions, loadingLabel, locale }: {
  copy: IntelligenceCopy;
  questions: readonly IntelligenceQuestion[];
  loadingLabel: string;
  locale: IntelligenceLocale;
}) {
  const ui = intelligenceGameCopy[locale];
  const [campaign, setCampaign] = useState<boolean | null>(null);
  const [progress, setProgress] = useState<IntelligenceProgressState>(initialProgress);
  const { step, answers } = progress;
  const [navigating, setNavigating] = useState(false);
  const [notice, setNotice] = useState("");
  const [leavingAnswer, setLeavingAnswer] = useState<PuzzleChoiceId | null>(null);
  const [calculationStage, setCalculationStage] = useState(0);
  const [sparks, setSparks] = useState(0);
  const [record, setRecord] = useState<{score: number; improved: boolean} | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const trackedStart = useRef(false);
  const pendingReward = useRef(false);
  const pendingNavigation = useRef(false);
  const onAdStarted = useCallback(() => {
    if (step !== "landing" || trackedStart.current) return;
    trackedStart.current = true;
    trackRewardedQuizStart();
  }, [step]);
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted });
  const { selected, select } = useDelayedAnswer();
  const selectedAnswer = selected ?? leavingAnswer;
  const totalQuestions = questions.length;
  const question = Math.min(answers.length, totalQuestions - 1);
  const { category, choices: choiceOptions, presentation } = questions[question];
  const calculationLabels = [ui.calculationGather, ui.calculationCheck, ui.calculationPrepare];
  const hits = step === "result" ? answers.map(choice => choice === CORRECT_PUZZLE_CHOICE_ID) : [];
  const total = hits.filter(Boolean).length;
  const mistakes = hits.flatMap((hit, index) => hit ? [] : [index]);
  let streak = 0;
  let bestStreak = 0;
  for (const hit of hits) {
    streak = hit ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  const showsAdNote = campaign !== false && (step === "landing" || step === "ready");
  const headingId = "intelligence-heading";
  const noteId = "intelligence-reward-note";
  const adNote = showsAdNote ? <p className={styles.adNote} id={noteId} data-ad-disclosure>{copy.adNote}</p> : null;

  useLayoutEffect(() => {
    setCampaign(hasNursePopup(window.location.search, window.location.pathname));
    try {
      const marker = new URLSearchParams(window.location.search).get(intelligenceStepParam);
      const restored = readIntelligenceProgress(window.sessionStorage.getItem(intelligenceSessionKey(locale)), marker, totalQuestions);
      if (restored) setProgress(restored);
    } catch {
      // Storage can be unavailable; the quiz still runs in memory.
    }
  }, [locale, totalQuestions]);

  useLayoutEffect(() => {
    if (step !== "landing") heading.current?.focus({preventScroll: true});
  }, [step, question]);

  useLayoutEffect(() => {
    if (step !== "landing") window.scrollTo({top: 0, behavior: "instant"});
  }, [step]);

  useEffect(() => {
    if (step !== "calculating") return;
    const timers = [
      window.setTimeout(() => setCalculationStage(1), calculationPhaseMs),
      window.setTimeout(() => setCalculationStage(2), calculationPhaseMs * 2),
      window.setTimeout(() => {
        setProgress(previous => previous.step === "calculating" ? {...previous, step: "ready"} : previous);
      }, calculationPhaseMs * 3),
    ];
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [step]);

  useEffect(() => {
    if (step !== "result") return;
    try {
      const key = "intelligence:personal-best:ten-question:" + locale;
      const value = window.localStorage.getItem(key);
      const previous = value !== null && /^\d{1,3}$/.test(value) && Number(value) <= totalQuestions ? Number(value) : null;
      if (previous === null || total > previous) window.localStorage.setItem(key, String(total));
      setRecord({score: Math.max(previous ?? 0, total), improved: previous !== null && total > previous});
    } catch {
      // The quiz is fully usable with browser storage disabled.
    }
  }, [locale, step, total, totalQuestions]);

  function openPage(next: IntelligenceProgressState, departingAnswer?: PuzzleChoiceId) {
    if (pendingNavigation.current) return;
    try {
      const destination = new URL(window.location.href);
      const marker = intelligencePageMarker(next);
      if (marker === null) {
        window.sessionStorage.removeItem(intelligenceSessionKey(locale));
        destination.searchParams.delete(intelligenceStepParam);
      } else {
        window.sessionStorage.setItem(intelligenceSessionKey(locale), JSON.stringify(next));
        destination.searchParams.set(intelligenceStepParam, marker);
      }
      if (destination.href === window.location.href) {
        setProgress(next);
        return;
      }
      pendingNavigation.current = true;
      // Keep the committed choice visible while the next document is loading.
      if (departingAnswer) setLeavingAnswer(departingAnswer);
      setNavigating(true);
      window.location.replace(destination.href);
    } catch {
      pendingNavigation.current = false;
      setLeavingAnswer(null);
      setNavigating(false);
      setProgress(next);
    }
  }

  function answer(choice: PuzzleChoiceId) {
    if (step !== "question" || pendingNavigation.current) return;
    select(choice, () => {
      const nextAnswers = [...answers, choice];
      openPage({answers: nextAnswers, step: nextAnswers.length === totalQuestions ? "calculating" : "question"}, choice);
    });
  }

  async function passRewardGate(complete: () => void) {
    if (busy || pendingReward.current || pendingNavigation.current || campaign === null) return;
    setNotice("");
    if (!campaign) return complete();
    pendingReward.current = true;
    let earned = false;
    let unavailable = false;
    try {
      await runGate(() => {
        earned = true;
        complete();
      }, {
        retryOnClose: false,
        scrollAfter: false,
        onUnavailable: () => { unavailable = true; },
      });
    } finally {
      pendingReward.current = false;
    }
    if (!earned) setNotice(unavailable ? copy.adUnavailable : copy.adClosed);
  }

  function start() {
    if (step === "landing") void passRewardGate(() => openPage({answers: [], step: "question"}));
  }

  function seeResults() {
    if (step === "ready") void passRewardGate(() => openPage({answers, step: "result"}));
  }

  function replay() {
    openPage(initialProgress());
    setCalculationStage(0);
    setSparks(0);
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
      aria-labelledby={headingId} data-google-interstitial="false"
      onKeyDown={event => {
        if (step !== "question" || selectedAnswer !== null || navigating || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        if (!/^[123]$/.test(event.key)) return;
        const choice = choiceOptions[Number(event.key) - 1];
        if (choice) {
          event.preventDefault();
          answer(choice.id);
        }
      }}>
      {step === "landing" ? (
        <div className={styles.landing} data-intelligence-landing onClick={event => {
          if (!(event.target instanceof Element) || event.target.closest("button, [data-ad-disclosure]")) return;
          if (window.getSelection()?.isCollapsed !== false) start();
        }}>
          <span className={styles.brain} aria-hidden="true">🧠</span>
          <h1 id={headingId}>{copy.title}</h1>
          <p className={styles.intro}>{copy.intro}</p>
          <button ref={startButton} type="button" className={styles.primary} disabled={busy || navigating}
            aria-describedby={showsAdNote ? noteId : undefined} onClick={start}>
            {busy ? loadingLabel : copy.start}{!busy && <span aria-hidden="true" className={styles.arrow}>→</span>}
          </button>
          {adNote}
        </div>
      ) : step === "question" ? (
        <div className={styles.quiz} data-intelligence-question>
          <IntelligenceProgress label={intelligenceText(copy.categoryProgress, {category})}
            question={question + 1} total={questions.length}
            text={intelligenceText(copy.question, {number: question + 1, total: questions.length})} />
          <div className={styles.stem}>
            <h2 id={headingId} ref={heading} tabIndex={-1}>{presentation.question}</h2>
            {presentation.display && <p className={styles.stimulus} dir="ltr">{presentation.display}</p>}
          </div>
          <div className={`${styles.answers} ${styles.neutralAnswers}`} key={question} aria-busy={selectedAnswer !== null || navigating}>
            {choiceOptions.map(choice => (
              <PressFeedbackButton className={styles.answer} type="button" key={choice.id}
                selected={selectedAnswer === choice.id} aria-pressed={selectedAnswer === choice.id}
                disabled={selectedAnswer !== null || navigating} onClick={() => answer(choice.id)}>{choice.label}</PressFeedbackButton>
            ))}
          </div>
        </div>
      ) : step === "calculating" || step === "ready" ? (
        <div className={styles.checkpoint} data-intelligence-phase={step}>
          <div className={styles.scoreHero}>
            {step === "calculating"
              ? <span className={styles.resultSpinner} aria-hidden="true" />
              : <span className={styles.celebration} aria-hidden="true">✓</span>}
            <h2 className={styles.pendingHeading} id={headingId} ref={heading} tabIndex={-1}>{step === "calculating" ? ui.calculating : copy.complete}</h2>
            {step === "calculating" && <>
              <div className={styles.calculationTrack} aria-hidden="true">
                {calculationLabels.map((label, index) => <span key={label} data-active={calculationStage >= index || undefined} />)}
              </div>
              <p className={styles.calculationStatus} role="status">{calculationLabels[calculationStage]}</p>
              <button type="button" className={styles.calculationNudge} onClick={() => setSparks(value => value + 1)}>
                <span className={styles.nudgeIcon} aria-hidden="true">
                  🧠{sparks > 0 && <span className={styles.nudgeSpark} key={sparks}>{sparks % 2 ? "✦" : "✧"}</span>}
                </span>
                {ui.calculationNudge}
              </button>
            </>}
          </div>
          {step === "ready" && <>
            <p className={styles.resultNote}>{copy.resultsReady}</p>
            <button type="button" className={styles.primary} disabled={busy || navigating}
              aria-describedby={showsAdNote ? noteId : undefined} onClick={seeResults}>
              {busy ? loadingLabel : copy.finalResults}
            </button>
            {adNote}
          </>}
        </div>
      ) : (
        <div className={styles.results} data-intelligence-results>
          <div className={styles.scoreHero}>
            <span className={styles.celebration} aria-hidden="true">{rank[0]}</span>
            <p className={styles.kicker}>{intelligenceText(ui.everything, {total: totalQuestions})}</p>
            <h2 id={headingId} ref={heading} tabIndex={-1} aria-label={intelligenceText(copy.score, {score: total, total: totalQuestions})}>
              {total} / {totalQuestions}
            </h2>
            <p className={styles.reaction}>{rank[1]}</p>
            {record && <p className={styles.record}>{record.improved ? ui.newRecord : intelligenceText(ui.record, {score: record.score, total: totalQuestions})}</p>}
          </div>
          <dl className={styles.stats}>
            <div><dt>{ui.bestStreak}</dt><dd>{bestStreak}</dd></div>
            <div><dt>{ui.correctCount}</dt><dd>{total}</dd></div>
            <div><dt>{ui.incorrectCount}</dt><dd>{mistakes.length}</dd></div>
          </dl>
          <button type="button" className={styles.primary} onClick={replay}>{ui.replay}</button>
          <details className={styles.breakdown} open>
            <summary>{ui.breakdown}</summary>
            <ol aria-label={copy.scoresByCategory}>
              {questions.map((item, index) => <li key={item.category}><span>{item.category}</span><strong>{hits[index] ? 1 : 0}/1</strong></li>)}
            </ol>
          </details>
          <div className={styles.review}>
            <h3>{intelligenceText(copy.incorrectAnswers, {count: mistakes.length})}</h3>
            {mistakes.length === 0 ? <p>{copy.allCorrect}</p> : mistakes.map(index => {
              const item = questions[index];
              const picked = item.choices.find(choice => choice.id === answers[index]);
              const correct = item.choices.find(choice => choice.id === CORRECT_PUZZLE_CHOICE_ID);
              return (
                <section key={item.category} aria-label={intelligenceText(copy.missedCategory, {category: item.category})}>
                  <h4>{item.category}</h4>
                  <ol><li value={index + 1}>
                    <strong>{item.prompt}</strong>
                    <p>{copy.yourAnswer} {picked?.label}</p>
                    <p><strong>{copy.correctAnswer}</strong> {correct?.label}</p>
                  </li></ol>
                </section>
              );
            })}
          </div>
          <p className={styles.disclaimer}>{copy.quickDisclaimer}</p>
        </div>
      )}
      {notice && <p className={styles.notice} role="status">{notice}</p>}
    </section>
  );
}
