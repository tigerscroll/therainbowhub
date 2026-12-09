"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useStrictRewardedCheckpoint } from "@/components/experience/useStrictRewardedCheckpoint";
import { intelligenceText, type IntelligenceEdition } from "@/lib/intelligenceCopy";
import { intelligenceGameCopy, intelligenceQuestionPresentation } from "@/lib/intelligenceGameCopy";
import { CORRECT_PUZZLE_CHOICE_ID, puzzleChoiceLabel, puzzleChoices, type PuzzleChoiceId } from "@/lib/intelligenceRounds";
import type { IntelligenceLocale } from "@/lib/intelligenceRoutes";
import { intelligencePageMarker, intelligenceRoundOffset, intelligenceSessionKey, intelligenceStepParam, readIntelligenceProgress, type IntelligenceProgressState } from "@/lib/intelligenceSession";
import { intelligenceThirdChoices } from "@/lib/intelligenceThirdChoices";
import { hasNursePopup } from "@/lib/nursePopup";
import { trackRewardedQuizStart } from "@/lib/tracking";
import { IntelligenceProgress } from "./IntelligenceProgress";
import { PressFeedbackButton } from "./PressFeedbackButton";
import { useDelayedAnswer } from "./useDelayedAnswer";
import styles from "./IntelligenceExperience.module.css";

function initialProgress(): IntelligenceProgressState {
  return { step: "landing", round: 0, answers: [] };
}

function puzzleText(text: string, locale: IntelligenceLocale) {
  if (locale !== "ar") return text;
  // Keep maths, clock times and digit strings in their written order inside RTL prose.
  return text.split(/(\d+(?:[.:]\d+|[²³])*(?:[%°])?(?:\s*[,×÷+−–]\s*\d+(?:[.:]\d+|[²³])*(?:[%°])?)*)/gu)
    .map((part, index) => index % 2 ? <bdi dir="ltr" key={index}>{part}</bdi> : part);
}

export function IntelligenceExperience({ edition, loadingLabel, locale }: {
  edition: IntelligenceEdition;
  loadingLabel: string;
  locale: IntelligenceLocale;
}) {
  const { copy, rounds } = edition;
  const ui = intelligenceGameCopy[locale];
  const extra = intelligenceThirdChoices[locale];
  const roundLengths = useMemo(() => rounds.map(({questions}) => questions.length), [rounds]);
  const [campaign, setCampaign] = useState<boolean | null>(null);
  const [progress, setProgress] = useState<IntelligenceProgressState>(initialProgress);
  const { step, round, answers } = progress;
  const [notice, setNotice] = useState("");
  const [studiedKey, setStudiedKey] = useState("");
  const [record, setRecord] = useState<{score: number; improved: boolean} | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const trackedStart = useRef(false);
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
  const { category, questions } = rounds[round];
  const nextRound = rounds[round + 1];
  const offset = intelligenceRoundOffset(roundLengths, round);
  const totalQuestions = intelligenceRoundOffset(roundLengths, rounds.length);
  const question = Math.min(answers.length - offset, questions.length - 1);
  const current = questions[question];
  const choiceOptions = puzzleChoices(current, round, question, extra[round][question]);
  const presentation = intelligenceQuestionPresentation(current[0], round);
  const questionKey = `${round}:${question}`;
  const isStudy = step === "question" && Boolean(presentation.study) && studiedKey !== questionKey;
  const roundLabel = intelligenceText(copy.round, {number: round + 1, total: rounds.length, category});
  const hits = answers.map(choice => choice === CORRECT_PUZZLE_CHOICE_ID);
  const roundScore = hits.slice(offset, offset + questions.length).filter(Boolean).length;
  const total = hits.filter(Boolean).length;
  const mistakeCount = hits.length - total;
  let streak = 0;
  let bestStreak = 0;
  for (const hit of hits) {
    streak = hit ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
  }
  const showsAdNote = campaign !== false && (step === "landing" || step === "checkpoint");
  const headingId = "intelligence-heading";
  const noteId = "intelligence-reward-note";
  const adNote = showsAdNote ? <p className={styles.adNote} id={noteId} data-ad-disclosure>{copy.adNote}</p> : null;

  useLayoutEffect(() => {
    setCampaign(hasNursePopup(window.location.search, window.location.pathname));
    try {
      const marker = new URLSearchParams(window.location.search).get(intelligenceStepParam);
      const restored = readIntelligenceProgress(window.sessionStorage.getItem(intelligenceSessionKey(locale)), marker, roundLengths);
      if (restored) setProgress(restored);
    } catch {
      // Storage can be unavailable; the quiz still runs in memory.
    }
  }, [locale, roundLengths]);

  useLayoutEffect(() => {
    if (step === "landing") return;
    heading.current?.focus({preventScroll: true});
    const scrollToTop = () => window.scrollTo({top: 0, behavior: "instant"});
    scrollToTop();
    // The browser can restore the old scroll position after a same-document transition.
    const frame = window.requestAnimationFrame(scrollToTop);
    return () => window.cancelAnimationFrame(frame);
  }, [step, questionKey, isStudy]);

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

  function showStep(next: IntelligenceProgressState) {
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
      // Save every answer, but only change the URL at round and screen boundaries.
      if (destination.href !== window.location.href) {
        window.history.replaceState(null, "", destination.href);
      }
    } catch {
      // Keep advancing in memory if session storage or history is unavailable.
    }
    setProgress(next);
  }

  function answer(choice: PuzzleChoiceId) {
    if (step !== "question" || isStudy) return;
    select(choice, () => {
      const nextAnswers = [...answers, choice];
      showStep({answers: nextAnswers, round, step: question === questions.length - 1 ? "checkpoint" : "question"});
    });
  }

  function continueCampaign(complete: () => void) {
    if (busy || campaign === null) return;
    setNotice("");
    if (!campaign) return complete();
    void passRewardGate(complete);
  }

  function start() {
    if (step === "landing") continueCampaign(() => showStep({answers: [], round: 0, step: "question"}));
  }

  function continueRound() {
    if (step === "checkpoint") continueCampaign(() => showStep(nextRound
      ? {answers, round: round + 1, step: "question"}
      : {answers, round, step: "result"}));
  }

  function replay() {
    showStep(initialProgress());
    setStudiedKey("");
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
  const perfectRound = roundScore === questions.length;
  const sharpRound = roundScore >= Math.ceil(questions.length * .8);
  const halfway = round + 1 === Math.ceil(rounds.length / 2);
  const roundReaction = !nextRound ? copy.complete : perfectRound ? ui.perfectRound
    : halfway ? ui.halfway : sharpRound ? ui.sharpRound : ui.roundComplete;
  const roundBadge = perfectRound ? "🏆" : !nextRound ? "🏁" : sharpRound ? "⚡" : "✓";

  return (
    <section className={styles.frame} data-intelligence-experience
      data-campaign={campaign || undefined} data-popup-resolved={campaign !== null || undefined}
      aria-labelledby={headingId} data-google-interstitial="false"
      onKeyDown={event => {
        if (step !== "question" || isStudy || selectedAnswer !== null || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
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
          <h1 id={headingId}>
            <span className={styles.publicTitle}>{copy.title}</span>
            <span className={styles.popupTitle}>{copy.popupTitle}</span>
          </h1>
          <p className={styles.intro}>{copy.intro}</p>
          <button ref={startButton} type="button" className={styles.primary} disabled={busy}
            aria-describedby={showsAdNote ? noteId : undefined} onClick={start}>
            {busy ? loadingLabel : copy.start}{!busy && <span aria-hidden="true" className={styles.arrow}>{locale === "ar" ? "←" : "→"}</span>}
          </button>
        </div>
      ) : step === "question" ? (
        <div className={styles.quiz} data-intelligence-question>
          <IntelligenceProgress label={intelligenceText(copy.categoryProgress, {category})}
            question={question + 1} total={questions.length}
            text={intelligenceText(copy.question, {number: question + 1, total: questions.length})} />
          <div className={styles.stem}>
            <h2 id={headingId} ref={heading} tabIndex={-1}>{isStudy ? ui.memorise : puzzleText(presentation.question, locale)}</h2>
            {(isStudy || presentation.display) && <p className={styles.stimulus} dir="ltr">{isStudy ? presentation.study : presentation.display}</p>}
          </div>
          {isStudy
            ? <button type="button" className={styles.primary} onClick={() => setStudiedKey(questionKey)}>{ui.ready}</button>
            : <div className={`${styles.answers} ${styles.neutralAnswers}`} key={questionKey} aria-busy={selectedAnswer !== null}>
              {choiceOptions.map(choice => (
                <PressFeedbackButton className={styles.answer} type="button" key={choice.id}
                  selected={selectedAnswer === choice.id} aria-pressed={selectedAnswer === choice.id}
                  disabled={selectedAnswer !== null} onClick={() => answer(choice.id)}>{puzzleText(choice.label, locale)}</PressFeedbackButton>
              ))}
            </div>}
        </div>
      ) : step === "checkpoint" ? (
        <div className={styles.checkpoint} data-intelligence-checkpoint>
          <div className={`${styles.scoreHero} ${styles.checkpointHero}`}>
            <p className={styles.checkpointRound} dir="auto">{roundLabel}</p>
            <div className={styles.checkpointMilestones} data-checkpoint-milestones aria-hidden="true">
              {rounds.map((item, index) => (
                <span key={item.category} data-completed={index <= round || undefined} data-current={index === round || undefined} />
              ))}
            </div>
            <div className={styles.checkpointEmblem} aria-hidden="true">
              <span className={styles.checkpointSpark}>✦</span>
              <span className={styles.checkpointBadge}>{roundBadge}</span>
              <span className={styles.checkpointSpark}>✧</span>
            </div>
            <h2 className={styles.checkpointScore} id={headingId} ref={heading} tabIndex={-1}
              aria-label={intelligenceText(copy.score, {score: roundScore, total: questions.length})}>
              <bdi dir="ltr">{roundScore}<span> / {questions.length}</span></bdi>
            </h2>
            <p className={styles.checkpointReaction}>{roundReaction}</p>
          </div>
          {nextRound ? <div className={styles.checkpointNext}>
            <span>{ui.nextTopic}</span><strong>{nextRound.category}</strong>
          </div>
            : <p className={styles.resultNote}>{copy.resultsReady}</p>}
          <button type="button" className={styles.primary} disabled={busy} data-next-round={Boolean(nextRound) || undefined}
            aria-describedby={showsAdNote ? noteId : undefined} onClick={continueRound}>
            {busy ? loadingLabel : (nextRound ? copy.nextRound : copy.finalResults)}
            {!busy && <span aria-hidden="true" className={styles.arrow}>{locale === "ar" ? "←" : "→"}</span>}
          </button>
        </div>
      ) : (
        <div className={styles.results} data-intelligence-results>
          <div className={styles.scoreHero}>
            <span className={styles.celebration} aria-hidden="true">{rank[0]}</span>
            <p className={styles.kicker}>{intelligenceText(ui.everything, {total: rounds.length})}</p>
            <h2 id={headingId} ref={heading} tabIndex={-1} aria-label={intelligenceText(copy.score, {score: total, total: totalQuestions})}>
              <bdi dir="ltr">{total} / {totalQuestions}</bdi>
            </h2>
            <p className={styles.reaction}>{rank[1]}</p>
            {record && <p className={styles.record}>{record.improved ? ui.newRecord : intelligenceText(ui.record, {score: record.score, total: totalQuestions})}</p>}
          </div>
          <dl className={styles.stats}>
            <div><dt>{ui.bestStreak}</dt><dd>{bestStreak}</dd></div>
            <div><dt>{ui.correctCount}</dt><dd>{total}</dd></div>
            <div><dt>{ui.incorrectCount}</dt><dd>{mistakeCount}</dd></div>
          </dl>
          <button type="button" className={styles.primary} onClick={replay}>{ui.replay}</button>
          <details className={styles.breakdown} open>
            <summary>{ui.breakdown}</summary>
            <ol aria-label={copy.scoresByCategory}>
              {rounds.map((item, index) => {
                const start = intelligenceRoundOffset(roundLengths, index);
                const score = hits.slice(start, start + item.questions.length).filter(Boolean).length;
                return <li key={item.category}><span>{item.category}</span><strong><bdi dir="ltr">{score}/{item.questions.length}</bdi></strong></li>;
              })}
            </ol>
          </details>
          <div className={styles.review}>
            <h3>{intelligenceText(copy.incorrectAnswers, {count: mistakeCount})}</h3>
            {mistakeCount === 0 ? <p>{copy.allCorrect}</p> : rounds.map((item, index) => {
              const start = intelligenceRoundOffset(roundLengths, index);
              const missed = item.questions.flatMap((puzzle, i) => hits[start + i] ? [] : [{puzzle, i}]);
              if (!missed.length) return null;
              return (
                <section key={item.category} aria-label={intelligenceText(copy.missedCategory, {category: item.category})}>
                  <h4>{item.category}</h4>
                  <ol>{missed.map(({puzzle, i}) => <li key={i} value={i + 1}>
                    <strong>{puzzleText(puzzle[0], locale)}</strong>
                    <p>{copy.yourAnswer} {puzzleText(puzzleChoiceLabel(puzzle, answers[start + i], extra[index][i]), locale)}</p>
                    <p><strong>{copy.correctAnswer}</strong> {puzzleText(puzzleChoiceLabel(puzzle, CORRECT_PUZZLE_CHOICE_ID, extra[index][i]), locale)}</p>
                  </li>)}</ol>
                </section>
              );
            })}
          </div>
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
