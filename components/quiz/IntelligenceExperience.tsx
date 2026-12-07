"use client";

import Script from "next/script";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRewardedGate } from "@/components/experience/useRewardedGate";
import { intelligenceText, type IntelligenceEdition } from "@/lib/intelligenceCopy";
import { intelligenceGameCopy, intelligenceQuestionPresentation } from "@/lib/intelligenceGameCopy";
import { CORRECT_PUZZLE_CHOICE_ID, puzzleChoiceLabel, puzzleChoices, type PuzzleChoiceId } from "@/lib/intelligenceRounds";
import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import { intelligenceThirdChoices } from "@/lib/intelligenceThirdChoices";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./IntelligenceExperience.module.css";

type Mistake = { round: number; question: number; picked: PuzzleChoiceId };
type Progress = {
  step: "landing" | "question" | "checkpoint" | "result";
  round: number;
  question: number;
  scores: number[];
  hits: boolean[];
  mistakes: Mistake[];
  streak: number;
  bestStreak: number;
};

function initialProgress(): Progress {
  return { step: "landing", round: 0, question: 0, scores: [0], hits: [], mistakes: [], streak: 0, bestStreak: 0 };
}

export function IntelligenceExperience({ edition, loadingLabel, locale }: {
  edition: IntelligenceEdition;
  loadingLabel: string;
  locale: IntelligenceLocale;
}) {
  const { copy, rounds } = edition;
  const ui = intelligenceGameCopy[locale];
  const extra = intelligenceThirdChoices[locale];
  const [campaign, setCampaign] = useState<boolean | null>(null);
  const [progress, setProgress] = useState<Progress>(initialProgress);
  const [notice, setNotice] = useState("");
  const [studiedKey, setStudiedKey] = useState("");
  const [record, setRecord] = useState<{score: number; improved: boolean} | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLElement>(null);
  const trackedStart = useRef(false);
  const pendingReward = useRef(false);
  const onAdStarted = useCallback(() => {
    if (trackedStart.current) return;
    trackedStart.current = true;
    trackRewardedQuizStart();
  }, []);
  const { busy, runGate } = useRewardedGate({ attempts: 1, requireClose: true, onAdStarted });
  const { selected, select } = useDelayedAnswer();
  const { step, round, question, scores, hits, mistakes, streak, bestStreak } = progress;
  const { category, questions } = rounds[round];
  const next = rounds[round + 1];
  const current = questions[question];
  const choiceOptions = puzzleChoices(current, round, question, extra[round][question]);
  const presentation = intelligenceQuestionPresentation(current[0], round);
  const questionKey = round + ":" + question;
  const isStudy = Boolean(presentation.study && studiedKey !== questionKey);
  const totalQuestions = rounds.reduce((total, item) => total + item.questions.length, 0);
  const total = scores.reduce((sum, score) => sum + score, 0);
  const roundLabel = intelligenceText(copy.round, {number: round + 1, total: rounds.length, category});
  const isCorrect = selected === CORRECT_PUZZLE_CHOICE_ID;
  const visibleStreak = streak + Number(isCorrect);
  const hot = (isCorrect || selected === null) && visibleStreak >= 2;
  const feedback = hot ? intelligenceText(ui.streak, {count: visibleStreak}) : selected === null ? "" : isCorrect ? ui.correct : ui.wrong;
  const showsAdNote = campaign !== false && (step === "landing" || step === "checkpoint");
  const headingId = "intelligence-heading";
  const noteId = "intelligence-reward-note";
  const adNote = showsAdNote ? <p className={styles.adNote} id={noteId} data-ad-disclosure>{copy.adNote}</p> : null;

  useLayoutEffect(() => setCampaign(hasNursePopup(window.location.search, window.location.pathname)), []);

  useLayoutEffect(() => {
    if (step !== "landing") heading.current?.focus({preventScroll: true});
  }, [step, round, question, isStudy]);

  useLayoutEffect(() => {
    if (campaign) frame.current?.scrollTo(0, 0);
  }, [campaign, step, round]);

  useEffect(() => {
    if (step !== "result") return;
    try {
      const key = "intelligence:personal-best:v2:" + locale;
      const value = window.localStorage.getItem(key);
      const previous = value !== null && /^\d{1,3}$/.test(value) && Number(value) <= totalQuestions ? Number(value) : null;
      if (previous === null || total > previous) window.localStorage.setItem(key, String(total));
      setRecord({score: Math.max(previous ?? 0, total), improved: previous !== null && total > previous});
    } catch {
      // The quiz is fully usable with browser storage disabled.
    }
  }, [locale, step, total, totalQuestions]);

  function answer(choice: PuzzleChoiceId) {
    if (step !== "question" || isStudy) return;
    select(choice, () => {
      setProgress(previous => {
        if (previous !== progress) return previous;
        const correct = choice === CORRECT_PUZZLE_CHOICE_ID;
        const scores = [...previous.scores];
        if (correct) scores[round] += 1;
        const streak = correct ? previous.streak + 1 : 0;
        const result = {
          ...previous, scores, streak, bestStreak: Math.max(previous.bestStreak, streak),
          hits: [...previous.hits, correct],
          mistakes: correct ? previous.mistakes : [...previous.mistakes, {round, question, picked: choice}],
        };
        return question === questions.length - 1
          ? { ...result, step: "checkpoint" }
          : { ...result, question: question + 1 };
      });
    });
  }

  async function passRewardGate(complete: () => void) {
    if (busy || pendingReward.current || campaign === null) return;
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
    if (step === "landing") void passRewardGate(() => setProgress({...initialProgress(), step: "question"}));
  }

  function nextRound() {
    if (step !== "checkpoint") return;
    void passRewardGate(() => setProgress(previous => {
      if (previous !== progress) return previous;
      return next
        ? { ...previous, step: "question", round: round + 1, question: 0, scores: [...scores, 0], hits: [] }
        : { ...previous, step: "result" };
    }));
  }

  function replay() {
    setProgress(initialProgress());
    setStudiedKey("");
    setRecord(null);
    setNotice("");
    trackedStart.current = false;
    window.requestAnimationFrame(() => startButton.current?.focus({preventScroll: true}));
  }

  const roundScore = scores[round];
  const perfect = roundScore === questions.length;
  const strong = roundScore >= Math.ceil(questions.length * .8);
  const halfway = round + 1 === Math.ceil(rounds.length / 2);
  const rank = total === totalQuestions ? ["🏆", ui.flawless] : total >= totalQuestions * .85 ? ["⚡", ui.sharp]
    : total >= totalQuestions * .65 ? ["🎯", ui.rhythm] : ["🙌", ui.finished];

  return (
    <section ref={frame} className={styles.frame} data-intelligence-experience
      data-campaign={campaign || undefined} data-popup-resolved={campaign !== null || undefined}
      role={campaign ? "dialog" : undefined} aria-modal={campaign || undefined}
      aria-labelledby={headingId} data-google-interstitial="false"
      onKeyDown={event => {
        if (step !== "question" || isStudy || selected !== null || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        if (!/^[123]$/.test(event.key)) return;
        const choice = choiceOptions[Number(event.key) - 1];
        if (choice) {
          event.preventDefault();
          answer(choice.id);
        }
      }}>
      <Script
        id="intelligence-presage"
        type="text/javascript"
        data-ccid="CC-EF4723FCDA85"
        src="https://mwtw.presage.io/v1/tag.js"
        strategy="afterInteractive"
      />
      {step === "landing" ? (
        <div className={styles.landing} data-intelligence-landing onClick={event => {
          if (!(event.target instanceof Element) || event.target.closest("button, [data-ad-disclosure]")) return;
          if (window.getSelection()?.isCollapsed !== false) start();
        }}>
          <span className={styles.brain} aria-hidden="true">🧠</span>
          <h1 id={headingId}>{copy.title}</h1>
          <p className={styles.intro}>{copy.intro}</p>
          <button ref={startButton} type="button" className={styles.primary} disabled={busy}
            aria-describedby={showsAdNote ? noteId : undefined} onClick={start}>
            {busy ? loadingLabel : copy.start}{!busy && <span aria-hidden="true" className={styles.arrow}>→</span>}
          </button>
          {adNote}
        </div>
      ) : step === "question" ? (
        <div className={styles.quiz} data-intelligence-question>
          <p className={styles.topic}>{roundLabel}</p>
          <IntelligenceProgress label={intelligenceText(copy.categoryProgress, {category})}
            question={question + 1} total={questions.length}
            text={intelligenceText(copy.question, {number: question + 1, total: questions.length})} />
          <div className={styles.stem}>
            <h2 id={headingId} ref={heading} tabIndex={-1}>{isStudy ? ui.memorise : presentation.question}</h2>
            {(isStudy || presentation.display) && <p className={styles.stimulus} dir="ltr">{isStudy ? presentation.study : presentation.display}</p>}
          </div>
          {isStudy ? (
            <button type="button" className={styles.primary} onClick={() => setStudiedKey(questionKey)}>{ui.ready}</button>
          ) : (
            <div className={styles.answers} key={questionKey} aria-busy={selected !== null}>
              {choiceOptions.map(choice => (
                <PressFeedbackButton className={styles.answer} type="button" key={choice.id}
                  selected={selected === choice.id} disabled={selected !== null}
                  data-result={selected === choice.id ? isCorrect ? "correct" : "wrong" : undefined}
                  onClick={() => answer(choice.id)}>{choice.label}</PressFeedbackButton>
              ))}
            </div>
          )}
          <p className={styles.feedback} data-hot={hot || undefined} role="status">
            {hot && <span aria-hidden="true">🔥 </span>}{feedback}
          </p>
        </div>
      ) : step === "checkpoint" ? (
        <div className={styles.checkpoint} data-intelligence-checkpoint>
          <div className={styles.scoreHero}>
            <span className={styles.celebration} aria-hidden="true">{perfect ? "🏆" : strong ? "⚡" : halfway ? "🎯" : "🙌"}</span>
            <p className={styles.kicker}>{roundLabel}</p>
            <h2 id={headingId} ref={heading} tabIndex={-1}
              aria-label={intelligenceText(copy.score, {score: roundScore, total: questions.length})}>{roundScore} / {questions.length}</h2>
            <p className={styles.reaction}>{perfect ? ui.perfectRound : strong ? ui.sharpRound : halfway ? ui.halfway : copy.complete}</p>
            <div className={styles.points} aria-hidden="true">{hits.map((hit, index) => <span key={index} data-hit={hit || undefined} />)}</div>
          </div>
          {next ? <div className={styles.nextTopic}><span>{ui.nextTopic}</span><strong>{next.category}</strong></div>
            : <p className={styles.resultNote}>{copy.resultsReady}</p>}
          <button type="button" className={styles.primary} disabled={busy}
            aria-describedby={showsAdNote ? noteId : undefined} onClick={nextRound}>
            {busy ? loadingLabel : next ? copy.nextRound : copy.finalResults}
          </button>
          {adNote}
        </div>
      ) : (
        <div className={styles.results} data-intelligence-results>
          <div className={styles.scoreHero}>
            <span className={styles.celebration} aria-hidden="true">{rank[0]}</span>
            <p className={styles.kicker}>{intelligenceText(ui.everything, {total: rounds.length})}</p>
            <h2 id={headingId} ref={heading} tabIndex={-1} aria-label={intelligenceText(copy.score, {score: total, total: totalQuestions})}>
              {total} / {totalQuestions}
            </h2>
            <p className={styles.reaction}>{rank[1]}</p>
            {record && <p className={styles.record}>{record.improved ? ui.newRecord : intelligenceText(ui.record, {score: record.score, total: totalQuestions})}</p>}
          </div>
          <dl className={styles.stats}>
            <div><dt>{ui.bestStreak}</dt><dd>{bestStreak}</dd></div>
            <div><dt>{ui.perfectRounds}</dt><dd>{scores.filter((score, index) => score === rounds[index].questions.length).length}/{rounds.length}</dd></div>
            <div><dt>{ui.bestRound}</dt><dd>{Math.max(...scores)}/{rounds[0].questions.length}</dd></div>
          </dl>
          <button type="button" className={styles.primary} onClick={replay}>{ui.replay}</button>
          <details className={styles.breakdown} open>
            <summary>{ui.breakdown}</summary>
            <ol aria-label={copy.scoresByCategory}>
              {rounds.map((item, index) => <li key={item.category}><span>{item.category}</span><strong>{scores[index]}/{item.questions.length}</strong></li>)}
            </ol>
          </details>
          <div className={styles.review}>
            <h3>{intelligenceText(copy.incorrectAnswers, {count: mistakes.length})}</h3>
            {mistakes.length === 0 ? <p>{copy.allCorrect}</p> : rounds.map((item, index) => {
              const missed = mistakes.filter(mistake => mistake.round === index);
              if (!missed.length) return null;
              return (
                <section key={item.category} aria-label={intelligenceText(copy.missedCategory, {category: item.category})}>
                  <h4>{item.category}</h4>
                  <ol>{missed.map(({question, picked}) => {
                    const puzzle = item.questions[question];
                    return (
                      <li key={question} value={question + 1}>
                        <strong>{puzzle[0]}</strong>
                        <p>{copy.yourAnswer} {puzzleChoiceLabel(puzzle, picked, extra[index][question])}</p>
                        <p><strong>{copy.correctAnswer}</strong> {puzzleChoiceLabel(puzzle, CORRECT_PUZZLE_CHOICE_ID, extra[index][question])}</p>
                      </li>
                    );
                  })}</ol>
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
